#!/usr/bin/env python3
"""Read-only planning validation/dispatch; render writes only generated package docs.

No network, shell execution, production writes, task claims or git mutations.
"""
from __future__ import annotations

import argparse
import itertools
import json
import re
from collections import Counter
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent.parent
ALLOWED_STATES = {"todo", "in-progress", "review", "done", "blocked-decision", "blocked-environment", "needs-rework"}
REQUIRED = {"id", "title", "priority", "size", "kind", "triage", "depends_on", "lane", "stage", "spec_path", "problem", "design", "alternatives", "scope", "evidence", "implementation", "acceptance", "tests", "verification", "deletion", "rollback", "decision_gate"}


def read(name):
    return json.loads((ROOT / name).read_text())


def save(name, obj):
    (ROOT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + "\n")


def conflicts(tickets):
    hard, advisory = [], []
    for a, b in itertools.combinations(tickets, 2):
        aw, bw = set(a["scope"]["write"]), set(b["scope"]["write"])
        common = sorted(aw & bw)
        if common:
            hard.append({"a": a["id"], "b": b["id"], "paths": common})
        ar, br = set(a["scope"]["read_only"]), set(b["scope"]["read_only"])
        review = sorted((aw & br) | (bw & ar))
        if review:
            advisory.append({"a": a["id"], "b": b["id"], "paths": review})
    return {"write_write": hard, "write_read_review": advisory,
            "note": "Exact declared path intersections only. Distinct files may still share a semantic contract. No automatic lock acquisition."}


def cycle_check(tickets):
    graph = {t["id"]: t["depends_on"] for t in tickets}
    visiting, visited, errors = [], set(), []

    def visit(tid):
        if tid in visiting:
            errors.append("dependency cycle: " + " -> ".join(visiting[visiting.index(tid):] + [tid]))
            return
        if tid in visited or tid not in graph:
            return
        visiting.append(tid)
        for dep in graph[tid]:
            visit(dep)
        visiting.pop()
        visited.add(tid)
    for tid in graph:
        visit(tid)
    return errors


def preflight(data):
    """Reject malformed catalogs before render can write any file."""
    errors, specs, ids = [], [], []
    for t in data.get('tickets', []):
        tid = t.get('id', '<missing>')
        if REQUIRED - t.keys():
            errors.append(f'{tid}: missing required fields')
            continue
        if not re.fullmatch(r'[A-Z]+-[0-9]{2}(?:[A-Z]|-[A-Z]+)?', tid):
            errors.append(f'{tid}: unsafe ticket ID')
        if not re.fullmatch(r'issues/[0-9]{2,3}-[a-z0-9-]+\.md', t['spec_path']):
            errors.append(f'{tid}: spec_path must be a flat issues/NN-id.md path')
        ids.append(tid)
        specs.append(t['spec_path'])
        for p in t['scope']['write'] + t['scope']['read_only'] + t['scope']['new_at_baseline'] + t['scope']['dependency_created']:
            if not isinstance(p, str) or not p or str(PurePosixPath(p)) != p or p.startswith('/') or '\\' in p or '..' in PurePosixPath(p).parts or re.search(r'[\*?{}\r\n]', p):
                errors.append(f'{tid}: scope path must be exact canonical relative POSIX: {p}')
    if len(ids) != len(set(ids)):
        errors.append('duplicate ticket IDs')
    if len(specs) != len(set(specs)):
        errors.append('duplicate spec paths')
    for t in data.get('tickets', []):
        for dep in t.get('depends_on', []):
            if dep not in ids:
                errors.append(f'{t.get("id")}: unknown dependency {dep}')
    if not errors:
        errors.extend(cycle_check(data['tickets']))
    return errors


def held_ids(state):
    return {tid for tid, s in state['tickets'].items()
            if s.get('locks_held') or s['state'] in {'in-progress', 'review'}}


def validate(data, state, repo=None):
    errors, warnings = preflight(data), []
    if errors:
        return {'ok': False, 'errors': errors, 'warnings': warnings}
    tickets = data["tickets"]
    byid = {t['id']: t for t in tickets}
    ancestors = {}
    def ancestry(tid):
        if tid not in ancestors:
            direct = set(byid[tid]['depends_on'])
            ancestors[tid] = direct | set().union(*(ancestry(d) for d in direct)) if direct else set()
        return ancestors[tid]
    ids = [t["id"] for t in tickets]
    idset = set(ids)
    paths = set(read("evidence/tracked-paths.json")["paths"])
    if len(ids) != len(idset):
        errors.append("duplicate ticket IDs")
    errors.extend(cycle_check(tickets))
    for t in tickets:
        tid = t["id"]
        missing = REQUIRED - t.keys()
        if missing:
            errors.append(f"{tid}: missing fields {sorted(missing)}")
            continue
        if t["triage"] not in {"ready-for-agent", "needs-info"}:
            errors.append(f"{tid}: invalid triage")
        if t["decision_gate"] and t["triage"] != "needs-info":
            errors.append(f"{tid}: decision gate cannot be dispatched as ready")
        for dep in t["depends_on"]:
            if dep not in idset:
                errors.append(f"{tid}: unknown dependency {dep}")
        for key in ["problem", "design", "alternatives", "implementation", "acceptance", "verification", "deletion", "rollback"]:
            if not t[key]:
                errors.append(f"{tid}: empty {key}")
        if not t["scope"]["write"]:
            errors.append(f"{tid}: empty write scope")
        declared_new = set(t["scope"]["new_at_baseline"])
        for p in t['scope']['dependency_created']:
            producers = [d for d in ancestry(tid) if p in byid[d]['scope']['new_at_baseline'] and p in byid[d]['scope']['write']]
            if not producers:
                errors.append(f'{tid}: dependency-created path has no ancestor producer: {p}')
        for p in declared_new:
            if p in paths or p not in t['scope']['write']:
                errors.append(f'{tid}: new_at_baseline must be absent and writable: {p}')
        for d in ancestry(tid):
            removed = set(byid[d].get('deletion_inventory', {}).get('paths', []))
            broken = removed & set(t['scope']['write'] + t['scope']['read_only'] + t['tests']['existing'])
            if broken:
                errors.append(f'{tid}: paths deleted by prerequisite {d}: {sorted(broken)}')
        for p in t.get('deletion_inventory', {}).get('paths', []):
            if p not in t['scope']['write']:
                errors.append(f'{tid}: planned deletion lacks write scope: {p}')
            for other in tickets:
                oid = other['id']
                if oid == tid:
                    continue
                if p in other['scope']['write'] + other['scope']['read_only']:
                    if oid not in ancestry(tid) and tid not in ancestry(oid):
                        errors.append(f'{tid}/{oid}: unordered deletion/use of {p}; file mutex alone does not establish safe order')
        for p in t["scope"]["write"] + t["scope"]["read_only"]:
            if p.startswith("/") or ".." in Path(p).parts or re.search(r"[\*?{}]", p):
                errors.append(f"{tid}: non-exact or unsafe path {p}")
            if p not in paths and p not in declared_new and p not in t["scope"]["dependency_created"]:
                errors.append(f"{tid}: unclassified absent path {p}")
        for p in t["tests"]["existing"]:
            if p not in paths:
                errors.append(f"{tid}: existing test absent from baseline: {p}")
            if repo and not (repo / p).is_file():
                errors.append(f"{tid}: existing test absent from provided repo: {p}")
        for p in t["tests"]["new"]:
            if p in paths:
                errors.append(f"{tid}: new test already exists: {p}")
            if p not in t["scope"]["write"]:
                errors.append(f"{tid}: new test lacks write scope: {p}")
        if set(t["scope"]["write"]) & set(t["scope"]["read_only"]):
            errors.append(f"{tid}: same path is both read-only and writable")
        spec = ROOT / t["spec_path"]
        if not spec.is_file():
            errors.append(f"{tid}: missing rendered spec")
        elif spec.read_text() != ticket_markdown(t, byid):
            errors.append(f"{tid}: stale rendered specification: rerun render")
        s = state.get("tickets", {}).get(tid)
        if not s:
            errors.append(f"{tid}: missing execution state")
        elif s["state"] not in ALLOWED_STATES:
            errors.append(f"{tid}: invalid execution state")
        elif s["state"] == "done":
            for key in ["owner", "commits", "integrated_sha", "result", "reviewer", "acceptance_evidence"]:
                if not s.get(key):
                    errors.append(f"{tid}: done without {key}")
            if s.get("reviewer") == s.get("owner"):
                errors.append(f"{tid}: reviewer must differ from implementer")
            if s.get('integrated_sha') and not re.fullmatch(r'[0-9a-f]{40}', s['integrated_sha']):
                errors.append(f'{tid}: integrated_sha must be the full verified integration commit')
            if s.get("result") and not (ROOT / s["result"]).is_file():
                errors.append(f"{tid}: done result missing")
            if s.get('result') and s['result'] != f'results/{tid}.md':
                errors.append(f'{tid}: result must be the ticket-owned results/{tid}.md')
            for dep in t["depends_on"]:
                if state.get("tickets", {}).get(dep, {}).get("state") != "done":
                    errors.append(f"{tid}: done before dependency {dep}")
            if t["decision_gate"] and not s.get("decision_evidence"):
                errors.append(f"{tid}: done without decision evidence")
        if s and (s.get('locks_held') or s['state'] in {'in-progress', 'review'}):
            if not s.get('owner'):
                errors.append(f'{tid}: held lock without owner')
            if not s.get('locks_held'):
                errors.append(f'{tid}: active ticket must explicitly hold locks')
            if s['state'] == 'done':
                errors.append(f'{tid}: integrated done ticket must release locks')
            if s['state'] in {'in-progress', 'review'}:
                if t['triage'] != 'ready-for-agent' or (t['decision_gate'] and not s.get('decision_evidence')):
                    errors.append(f'{tid}: active ticket has an unresolved decision/triage gate')
                for dep in t['depends_on']:
                    if state.get('tickets', {}).get(dep, {}).get('state') != 'done':
                        errors.append(f'{tid}: active before integrated dependency {dep}')
    extra = set(state.get("tickets", {})) - idset
    if extra:
        errors.append(f"unknown execution IDs: {sorted(extra)}")
    if read("conflicts.json") != conflicts(tickets):
        errors.append("conflicts.json is stale: rerun render")
    held = held_ids(state)
    for conflict in conflicts(tickets)['write_write']:
        if conflict['a'] in held and conflict['b'] in held:
            errors.append(f'held write conflict {conflict["a"]}/{conflict["b"]}: {", ".join(conflict["paths"])}')
    if data["baseline_commit"] != read("evidence/summary.json")["commit"]:
        errors.append("ticket/source baseline mismatch")
    for path in ROOT.rglob("*.md"):
        for dest in re.findall(r"\[[^\]]*\]\(([^)]+)\)", path.read_text()):
            if re.match(r"[a-z]+:", dest) or dest.startswith("#") or "<" in dest:
                continue
            clean = dest.split("#", 1)[0]
            if clean and not (path.parent / clean).exists():
                errors.append(f"broken local link: {path.relative_to(ROOT)} -> {dest}")
    return {"ok": not errors, "ticket_count": len(tickets), "by_lane": dict(Counter(t["lane"] for t in tickets)),
            "by_triage": dict(Counter(t["triage"] for t in tickets)),
            "by_execution": dict(Counter(s["state"] for s in state["tickets"].values())),
            "dependency_edges": sum(len(t["depends_on"]) for t in tickets),
            "write_conflict_pairs": len(conflicts(tickets)["write_write"]),
            "existing_test_references": len(set(p for t in tickets for p in t["tests"]["existing"])),
            "errors": errors, "warnings": warnings}


def bullets(values):
    if not values:
        return "无。\n"
    if isinstance(values, str):
        return values + "\n"
    def description(value):
        if isinstance(value, str):
            return value
        if isinstance(value, dict) and 'path' in value:
            detail = '；'.join(f'{k}: {v}' for k, v in value.items() if k != 'path')
            return f'`{value["path"]}`' + ('：' + detail if detail else '')
        return json.dumps(value, ensure_ascii=False)
    return "\n".join("- " + description(v) for v in values) + "\n"


def ticket_markdown(t, byid):
    links = ", ".join(f'[{d}]({Path(byid[d]["spec_path"]).name})' for d in t["depends_on"])
    body = f'# {t["id"]}：{t["title"]}\n\nStatus: {t["triage"]}  \nPriority: {t["priority"]}  \nType: {t["kind"]}  \nSize: {t["size"]}（相对改动规模，不是工期承诺）  \nLane: {t["lane"]}  \nBlocked by: {links or "无代码依赖"}  \nBaseline: `{t["baseline_commit"]}`\n\n'
    body += '> 由 `tickets.json` 生成。执行状态以 `execution-state.json` 为准；ready-for-agent 不等于依赖已合并。按 [执行协议](../AGENT_RUNBOOK.md) 在独立 worktree 完成整票闭环。\n\n'
    body += f'## 问题与证据\n\n{t["problem"]}\n\n' + bullets(t["evidence"])
    body += f'\n## 选定设计\n\n{t["design"]}\n\n### 备选与复杂度\n\n' + bullets(t["alternatives"])
    body += '\n## 独占写范围\n\n' + bullets([f'`{p}`' for p in t['scope']['write']])
    body += '\n### 固定基线中尚不存在的路径\n\n' + bullets([f'`{p}`' for p in t['scope']['new_at_baseline']])
    body += '\n### 由依赖票创建的路径\n\n' + bullets([f'`{p}`' for p in t['scope']['dependency_created']])
    body += '\n### 只读契约与调用者\n\n' + bullets([f'`{p}`' for p in t['scope']['read_only']])
    body += '\n### Scope 说明与有条件扩展\n\n' + bullets(t['scope']['notes'])
    body += '\n新增或扩大的写范围必须先登记精确路径与锁冲突；不得把上述清单解释为无限制重写对应目录。\n'
    if t.get('caller_inventory'):
        body += '\n## Caller inventory\n\n' + bullets(t['caller_inventory'])
    if t.get('behavior_baseline'):
        body += '\n## 行为基线\n\n' + bullets(t['behavior_baseline'])
    body += '\n## 实施步骤\n\n' + '\n'.join(f'{i}. {v}' for i, v in enumerate(t['implementation'], 1)) + '\n'
    body += '\n## 验收\n\n' + bullets(t['acceptance'])
    body += '\n## 删除清单与退出条件\n\n' + bullets(t['deletion'])
    if t.get('deletion_inventory', {}).get('paths'):
        body += '\n计划删除文件：\n\n' + bullets([f'`{p}`' for p in t['deletion_inventory']['paths']])
    if t.get('deletion_inventory', {}).get('symbols'):
        body += '\n计划删除符号/职责：\n\n' + bullets(t['deletion_inventory']['symbols'])
    body += '\n## 测试与验证\n\n### 已存在的测试\n\n' + bullets([f'`{p}`' for p in t['tests']['existing']])
    if t.get('pre_migration_verification'):
        body += '\n### 删除前的专用基线命令\n\n' + bullets(t['pre_migration_verification'])
    body += '\n### 计划新增的测试（本包尚未实现）\n\n' + bullets([f'`{p}`' for p in t['tests']['new']])
    if t['tests'].get('purpose'):
        body += '\n' + bullets(t['tests']['purpose'])
    body += '\n### 执行要求\n\n' + bullets(t['verification'])
    body += '\n删除的测试不能再留在迁移后验证命令中；先运行旧基线，再对替代的真实生产 seam 运行新验证。相关测试通过后，按影响范围运行集成门禁。\n'
    body += '\n## 协调与不变量\n\n' + bullets(t.get('coordination', []) + t.get('guardrails', []))
    body += '\n## 决策门\n\n' + (t['decision_gate'] or '无产品/破坏性决策阻塞；按既有行为完成。若出现新的语义改变，记录明确问题，不擅自扩大范围。') + '\n'
    body += '\n## 回滚\n\n' + bullets(t['rollback'])
    body += f'\n## 完成交付\n\n完整 Conventional Commit、caller/deletion manifest、实际验证记录和独立 review；提交 `results/{t["id"]}.md`，使用 [结果模板](../templates/TICKET_RESULT.md)。由集成者更新执行状态。\n'
    body += '\n## Comments\n\n<!-- comments below this line are preserved by render -->\n'
    old = ROOT / t['spec_path']
    marker = '<!-- comments below this line are preserved by render -->\n'
    if old.exists() and marker in old.read_text():
        body += old.read_text().split(marker, 1)[1]
    else:
        body += '\n尚未领取或实施。\n'
    return body


def render(data):
    errors = preflight(data)
    if errors:
        raise ValueError('\n'.join(errors))
    tickets = data['tickets']
    byid = {t['id']: t for t in tickets}
    (ROOT / 'issues').mkdir(exist_ok=True)
    for t in tickets:
        (ROOT / t['spec_path']).write_text(ticket_markdown(t, byid))
    save('conflicts.json', conflicts(tickets))
    index = '# 实施工单索引\n\n由 `tickets.json` 生成；状态是分诊标签，实际领取和完成见 `execution-state.json`。规模 S/M/L 是风险与改动面的相对估计，不是时间承诺。逐票验证见 [results](results/README.md)。\n\n'
    index += '| ID | 优先级 | 规模 | 类型 | 分诊 | 依赖 | 目标 |\n| --- | --- | --- | --- | --- | --- | --- |\n'
    for t in tickets:
        index += f'| [{t["id"]}]({t["spec_path"]}) | {t["priority"]} | {t["size"]} | {t["kind"]} | {t["triage"]} | {", ".join(t["depends_on"]) or "—"} | {t["title"]} |\n'
    index += '\n父票只作历史映射，不可领取；全部替代关系见 `tickets.json.replacements`。\n'
    (ROOT / 'TICKET_INDEX.md').write_text(index)
    levels = {}
    def level(tid):
        if tid not in levels:
            levels[tid] = 0 if not byid[tid]['depends_on'] else 1 + max(level(d) for d in byid[tid]['depends_on'])
        return levels[tid]
    for tid in byid:
        level(tid)
    dep = '# 实施依赖与精确文件锁\n\n由 `tickets.json` 生成。拓扑层只说明前置关系，不表示同层都能并行；还必须检查 `conflicts.json` 和语义契约。需要决策的票不会因代码依赖完成而自动变为可领取。\n\n'
    dep += '| 拓扑层 | 工单 |\n| --- | --- |\n'
    for n in sorted(set(levels.values())):
        dep += '| ' + str(n) + ' | ' + ', '.join(f'[{tid}]({byid[tid]["spec_path"]})' for tid in byid if levels[tid] == n) + ' |\n'
    dep += '\n## 前置边\n\n| 工单 | 必须先完成 |\n| --- | --- |\n'
    for t in tickets:
        if t['depends_on']:
            dep += f'| {t["id"]} | {", ".join(t["depends_on"])} |\n'
    owners = {}
    for t in tickets:
        for p in t['scope']['write']:
            owners.setdefault(p, []).append(t['id'])
    dep += '\n## 多票共享写路径\n\n以下路径必须串行持有写锁。全量每对冲突在 `conflicts.json`；新增路径同样参与。只读/写交集为审查提醒，不能据此推断全部语义风险已覆盖。\n\n| 路径 | 票 |\n| --- | --- |\n'
    for p, tids in sorted(owners.items()):
        if len(tids) > 1:
            dep += f'| `{p}` | {", ".join(tids)} |\n'
    (ROOT / 'DEPENDENCIES.md').write_text(dep)
    return {'rendered_tickets': len(tickets), 'max_dependency_depth': max(levels.values())}


def next_batch(data, state, limit):
    tickets = data['tickets']
    active = held_ids(state)
    held = set(p for t in tickets if t['id'] in active for p in t['scope']['write'])
    chosen, blocked = [], []
    # Preserve curated priority/order within a wave; file locks can select a later independent item.
    order = sorted(tickets, key=lambda t: (t['stage'], t['priority'], t.get('dispatch_rank', 99), t['id']))
    for t in order:
        s = state['tickets'][t['id']]
        reasons = []
        if s['state'] in {'done', 'in-progress', 'review'}:
            continue
        if s['state'] not in {'todo', 'needs-rework'} or t['id'] in active:
            reasons.append('execution state: ' + s['state'] + '; owner/integrator must resume or explicitly release')
        if t['triage'] != 'ready-for-agent':
            reasons.append('triage needs-info; integrator must explicitly amend approved specification')
        if t['decision_gate'] and not s.get('decision_evidence'):
            reasons.append('decision evidence missing')
        missing = [d for d in t['depends_on'] if state['tickets'][d]['state'] != 'done']
        if missing:
            reasons.append('dependencies: ' + ', '.join(missing))
        collision = sorted(held & set(t['scope']['write']))
        if collision:
            reasons.append('write lock: ' + ', '.join(collision))
        if reasons:
            blocked.append({'id': t['id'], 'reasons': reasons})
        elif len(chosen) < limit:
            chosen.append({'id': t['id'], 'title': t['title'], 'spec': t['spec_path'], 'write_paths': len(t['scope']['write'])})
            held.update(t['scope']['write'])
    return {'dry_run': True, 'active': sorted(active), 'recommended': chosen, 'blocked_candidates': blocked,
            'note': '--limit is the number of ADDITIONAL recommendations; integrator must respect the total agent/worktree budget. No worktree, source edit, lock claim or remote action was performed. Review semantic and read/write intersections before claiming.'}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['render', 'validate', 'next'])
    parser.add_argument('--repo', type=Path)
    parser.add_argument('--limit', type=int, default=3)
    args = parser.parse_args()
    data, state = read('tickets.json'), read('execution-state.json')
    if args.command == 'render':
        errors = preflight(data)
        if errors:
            raise SystemExit('\n'.join(errors))
        result = render(data)
    elif args.command == 'validate':
        result = validate(data, state, args.repo)
    else:
        valid = validate(data, state, args.repo)
        if not valid['ok']:
            print(json.dumps(valid, ensure_ascii=False, indent=2))
            raise SystemExit(1)
        if not 1 <= args.limit <= 16:
            raise SystemExit('--limit must be between 1 and 16')
        result = next_batch(data, state, args.limit)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if args.command == 'validate' and not result['ok']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
