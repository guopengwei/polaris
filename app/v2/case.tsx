import { type LoaderFunctionArgs, replace, useLoaderData } from "react-router";
import { assignedRecoveries, insights } from "~/lib/v2/analysis.server";
import { assignedSources, verifyCaseView } from "~/lib/v2/attestation.server";
import { CareError, pendingInvitations, readCase } from "~/lib/v2/care.server";
import { readInsightTool } from "~/lib/v2/case-insights.server";
import { careContext } from "~/lib/v2/context.server";
import {
  guideReaders,
  sharedGuides,
  verifyGuideAccess,
} from "~/lib/v2/guide-sharing.server";
import { readCaseLabs } from "~/lib/v2/labs.server";
import { readFindings } from "~/lib/v2/record-extract.server";
import { readRecords, visitSources } from "~/lib/v2/records.server";
import { viewTag } from "~/lib/v2/session.server";
import { teamInbox } from "~/lib/v2/team.server";
import { readThread } from "~/lib/v2/thread.server";
import { readCaseTimeline } from "~/lib/v2/timeline.server";
import { visitBrief, visitRefreshDelay, visitSchedule } from "~/lib/v2/visit";
import { Backup } from "./backup";
import { Priorities } from "./care-preferences";
import { CaregiverPulse } from "./caregiver-pulse";
import { CaseTabs, useCaseTabs } from "./case-tabs";
import { CheckIn } from "./check-in";
import { Circle } from "./circle";
import { DoseDetails } from "./dose-details";
import { SharedGuides } from "./guide-sharing";
import { HelperSupport } from "./helper-support";
import { Insights } from "./insights";
import { SentInvitations } from "./invitations";
import { SharedMemories } from "./keepsakes";
import { Labs } from "./labs";
import { RecordTimeline } from "./record-timeline";
import { Records } from "./records";
import { ReviewSources } from "./review-sources";
import { useViewPost } from "./session-view";
import { SharedTasks, TaskRequest } from "./shared-tasks";
import { Nomination, RecordTime } from "./stewardship";
import { TeamItem } from "./team";
import { Timeline } from "./timeline";
import { treatmentRows } from "./treatment-history";
export async function loader({ context, params, request }: LoaderFunctionArgs) {
  const { db, actor, dataRequest } = context.get(careContext);
  const id = params.caseId ?? "";
  if (
    params.tab &&
    !["plan", "circle", "records", "insights", "labs", "timeline"].includes(
      params.tab,
    )
  )
    throw new Response(null, { status: 404 });
  try {
    const detail = await readCase(db, actor, id);
    const active = detail.access.scope === "patient" && !detail.archived;
    if ((params.tab === "labs" || params.tab === "timeline") && !active)
      throw new CareError(404);
    const ctx = { db, actor, caseId: id };
    const guides =
      params.tab === "insights" &&
      detail.access.scope === "patient" &&
      !detail.archived
        ? await insights(db, actor, id)
        : null;
    const copies =
      params.tab === "insights" &&
      !detail.archived &&
      detail.access.capabilities["guide.readShared"]
        ? await sharedGuides(db, actor, id, params.artifactId)
        : null;
    if (params.artifactId && !copies) {
      if (!guides) throw new CareError(404);
      guides.runs = guides.runs.filter(
        (run) => run.artifact === params.artifactId,
      );
      if (!guides.runs.length) throw new CareError(404);
    }
    const asOf = Date.now();
    const result = {
      ...detail,
      receiptSlot:
        !params.tab && !detail.archived && detail.access.scope === "patient"
          ? await viewTag(JSON.stringify(["check-in", actor.session, id]))
          : null,
      invitations:
        params.tab === "circle" &&
        detail.access.scope === "patient" &&
        !detail.archived
          ? await pendingInvitations(db, actor, id)
          : [],
      asOf,
      visitSources:
        !params.tab &&
        !detail.archived &&
        detail.access.scope === "patient" &&
        visitSchedule(detail.plan, asOf).visit
          ? await visitSources(db, actor, id)
          : [],
      assigned:
        detail.access.scope === "physician" &&
        (!params.tab || params.tab === "records")
          ? await assignedSources(db, actor, id)
          : null,
      guides,
      readers: guides
        ? await guideReaders(db, actor, id, params.artifactId)
        : [],
      copies,
      exactGuide: !!params.artifactId,
      thread:
        params.tab === "plan" &&
        !detail.archived &&
        detail.access.scope === "patient"
          ? await readThread(db, actor, id)
          : null,
      recoveries:
        params.tab === "insights" &&
        !detail.archived &&
        detail.access.scope === "manage"
          ? await assignedRecoveries(db, actor, id)
          : null,
      records:
        params.tab === "records" &&
        !detail.archived &&
        detail.access.capabilities["document.write"]
          ? await readRecords(db, actor, id)
          : null,
      labs: params.tab === "labs" ? await readCaseLabs(ctx) : null,
      timeline:
        params.tab === "timeline"
          ? await readCaseTimeline(ctx, detail.plan, asOf)
          : null,
      findings:
        params.tab === "records" && active ? await readFindings(ctx) : null,
      tool:
        guides && !params.artifactId
          ? await readInsightTool(ctx, request)
          : null,
      name: actor.name,
      id,
      tab: params.tab ?? "",
    };
    await verifyCaseView(db, actor, id, result);
    if (copies) await verifyGuideAccess(db, actor, id, copies);
    return {
      ...result,
      followUps:
        !params.tab && detail.access.scope === "nurse"
          ? await teamInbox(db, actor, id)
          : [],
    };
  } catch (error) {
    // Revalidation can observe revocation before the socket close arrives.
    // Return to the authorized inbox even if React unmounts the socket hook.
    if (error instanceof CareError && error.status === 404 && dataRequest)
      throw replace("/inbox");
    if (error instanceof CareError)
      throw new Response(null, { status: error.status });
    throw error;
  }
}

import { Inbox, RefreshCw, Settings } from "lucide-react";
import { useRef, useState } from "react";
import { useCareRefresh } from "~/hooks/use-care-refresh";
import { getAcuteRiskResponse } from "~/lib/clinical/acute-risk";
import type { Command } from "~/lib/v2/commands";
import { useCopy } from "./language";
import { ReplyStamp } from "./nurse-reply";
import { latest, Plan, VisitPreview } from "./plan";

export default function Case() {
  const data = useLoaderData<typeof loader>();
  const { t, lang, scope, live } = useCopy();
  const viewPost = useViewPost();
  const brief = visitBrief(data.plan, data.asOf, data.notes);
  const visit = brief?.visit;
  const { last, refresh } = useCareRefresh(
    data.id,
    data.access.scope === "nurse" ||
      !!data.recoveries?.length ||
      (!!data.records?.delegated && data.records.documents.length > 0) ||
      data.reminders.some(
        (r) => r.state === "pending" && r.due * 1000 <= data.asOf + 15000,
      ) ||
      data.notes.some(
        (n) =>
          n.state &&
          n.state !== "resolved" &&
          (n.state !== "backup" || n.backupRequest !== null),
      ),
    !data.tab || data.tab === "plan"
      ? visitRefreshDelay(visit?.instant, data.asOf)
      : undefined,
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const pending = useRef(new Map<string, string>());
  const lock = useRef(false);
  const covered = data.members.filter((m) => m.covered === 1);
  const active = latest(data);
  const comfort = active
    .map((row) => row.entry)
    .find((entry) => entry.kind === "comfort")?.enabled;
  const priority = active.find((row) => row.entry.kind === "goal")?.entry;
  const dose = active.find((row) => row.entry.kind === "dose");
  const managers = data.members.filter(
    (m) => m.scope === "manage" && m.confirmed !== null,
  );
  const patient = data.access.scope === "patient";
  const root = `/cases/${data.id}`;
  const tabs = useCaseTabs(patient && !data.archived);
  const heading = tabs.find(([tab]) => tab === data.tab)?.[1];
  async function save(input: Command, message: string) {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setStatus("");
    setError("");
    const body = JSON.stringify(input);
    const key = pending.current.get(body) ?? crypto.randomUUID();
    pending.current.set(body, key);
    try {
      const post = () =>
        viewPost(`/api${root}/actions`, {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key, input }),
        });
      // A live refresh can change the matching dose IDs after a lost reply.
      // Replay the exact confirmed command once before rebuilding the form.
      const response =
        input.kind === "dose" ||
        input.kind === "claim" ||
        input.kind === "finishTask" ||
        input.kind === "returnTask" ||
        input.kind === "shareSource" ||
        input.kind === "stopSource" ||
        input.kind === "shareGuide" ||
        input.kind === "stopGuide" ||
        input.kind === "shareMemory" ||
        input.kind === "stopMemory" ||
        input.kind === "stopCircle" ||
        input.kind === "update" ||
        input.kind === "shareDraft" ||
        input.kind === "shareQuestion" ||
        input.kind === "helperSupport" ||
        input.kind === "supportAvailability"
          ? await post().catch(post)
          : await post();
      if (response.status === 401 || response.status === 404) {
        location.replace("/inbox");
        return false;
      }
      if (
        response.status === 409 &&
        (input.kind === "task" ||
          input.kind === "shareSource" ||
          input.kind === "stopSource" ||
          input.kind === "shareGuide" ||
          input.kind === "stopGuide" ||
          input.kind === "shareMemory" ||
          input.kind === "stopMemory" ||
          input.kind === "stopCircle" ||
          input.kind === "update" ||
          input.kind === "helperSupport" ||
          input.kind === "supportAvailability" ||
          input.kind === "shareDraft")
      ) {
        await refresh();
        setError(
          t(
            "Availability changed. Check the current recipients before trying again.",
            "接收状态已更改。请核对当前接收人后再试。",
            "تغيّرت حالة التوفر. راجع المستلمين الحاليين قبل إعادة المحاولة.",
          ),
        );
        return false;
      }
      if (response.status === 409 && input.kind === "invite") {
        await refresh();
        setError(
          t(
            "Invitation not sent. Check existing members and pending invitations before trying again.",
            "未发送邀请。请先查看现有成员和待处理的邀请，再重试。",
            "لم تُرسل الدعوة. راجع الأعضاء الحاليين والدعوات المعلّقة قبل المحاولة مجددًا.",
          ),
        );
        return false;
      }
      if (response.status === 409 && input.kind === "dose") {
        await refresh();
        setError(
          t(
            "The log changed. Check the latest entries before saving again.",
            "记录已更改，请核对最新记录后再保存。",
            "تغير السجل. راجع أحدث الإدخالات قبل الحفظ مجددًا.",
          ),
        );
        return false;
      }
      if (response.status === 409 || response.status === 403) {
        setError(
          t(
            "This action is unavailable. Refresh to check what changed.",
            "此操作不可用。请刷新。",
            "الإجراء غير متاح. حدّث الصفحة.",
          ),
        );
        return false;
      }
      if (!response.ok) throw new Error();
      await refresh();
      pending.current.delete(body);
      setStatus(message);
      return true;
    } catch {
      setError(
        t(
          "Couldn’t confirm it was saved. Retry the same entry.",
          "无法确认是否已保存。请重试相同内容。",
          "تعذر تأكيد الحفظ. أعد إرسال نفس الإدخال.",
        ),
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const privateLabel = t("Only you", "仅自己", "أنت فقط");
  const tasks = <SharedTasks data={data} save={save} busy={busy} />;
  const ask = patient && (
    <TaskRequest
      key={data.id}
      data={data}
      comfort={!!comfort}
      save={save}
      busy={busy}
    />
  );
  const members = patient && (
    <section>
      <h2>{t("Who can help", "照护成员", "المساعدون")}</h2>
      {data.members.map((m) => (
        <article key={m.id}>
          <strong>
            {m.name} ·{" "}
            {scope(m.scope === "manage" && !m.confirmed ? "view" : m.scope)}
          </strong>
          {m.scope === "manage" && (
            <p>
              {t(
                "After confirmation, this person can upload files and complete reviews or free retries you assign. They cannot spend credits.",
                "确认后可上传文件、处理您指定的审核或免费重试，不可消费积分。",
                "بعد التأكيد يمكنه رفع الملفات وإتمام المراجعات أو إعادة المحاولات المجانية التي تسندها إليه دون إنفاق رصيد.",
              )}
            </p>
          )}
          {(m.scope === "nurse" && !m.covered) ||
          (m.scope === "physician" && !m.physicianCredential) ||
          (m.scope === "navigator" && !m.navigator) ? (
            <p>
              {t(
                "This role is inactive. To offer View access, remove this membership and send a new invitation.",
                "此角色尚未生效。如需授予查看权限，请先移除此成员，再重新邀请。",
                "هذا الدور غير نشط. لمنح صلاحية العرض، أزل هذه العضوية وأرسل دعوة جديدة.",
              )}
            </p>
          ) : (
            m.scope !== "view" && (
              <button
                type="button"
                disabled={busy}
                className="quiet"
                onClick={() =>
                  save(
                    { kind: "downgrade", grant: m.id },
                    t("Changed to View", "已改为查看", "تم التغيير إلى عرض"),
                  )
                }
              >
                {t("Change to View", "改为查看", "تغيير إلى عرض")} · {m.name}
              </button>
            )
          )}
          {m.scope === "manage" && !m.confirmed && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                save(
                  { kind: "confirm", grant: m.id },
                  t("Manage confirmed", "已确认管理权", "تم تأكيد الإدارة"),
                )
              }
            >
              {t("Confirm Manage", "确认管理权", "تأكيد الإدارة")}
            </button>
          )}
          <button
            type="button"
            className="quiet"
            disabled={busy}
            onClick={() =>
              save(
                { kind: "revoke", grant: m.id },
                t("Access removed", "已移除权限", "تم إلغاء الوصول"),
              )
            }
          >
            {t("Remove", "移除", "إزالة")} {m.name}
          </button>
        </article>
      ))}
      <SentInvitations
        invitations={data.invitations}
        busy={busy}
        withdraw={(invitation) =>
          void save(
            { kind: "withdrawInvite", invitation },
            t("Invitation withdrawn", "已撤回邀请", "سُحبت الدعوة"),
          )
        }
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void save(
            {
              kind: "invite",
              recipient: String(form.get("recipient")),
              scope:
                form.get("scope") === "navigator"
                  ? "navigator"
                  : form.get("scope") === "physician"
                    ? "physician"
                    : form.get("scope") === "nurse"
                      ? "nurse"
                      : form.get("scope") === "view"
                        ? "view"
                        : form.get("scope") === "manage"
                          ? "manage"
                          : "coordinate",
            },
            t(
              "Invitation saved in their inbox",
              "邀请已存入对方收件箱",
              "تم حفظ الدعوة في الوارد",
            ),
          );
        }}
      >
        <label htmlFor="invite-recipient">
          {t("Invite someone", "邀请亲友", "دعوة شخص")}
          {live ? (
            <input
              id="invite-recipient"
              name="recipient"
              type="email"
              required
              maxLength={254}
              autoComplete="off"
              dir="ltr"
            />
          ) : (
            <select id="invite-recipient" name="recipient">
              {["Lin", "Kai", "Nora", "Uma", "Sam"].map((name) => (
                <option key={name} value={`${name.toLowerCase()}@example.test`}>
                  {name}
                </option>
              ))}
            </select>
          )}
        </label>
        <label>
          {t("Access", "权限", "الصلاحية")}
          <select name="scope">
            {[
              "coordinate",
              "view",
              "manage",
              ...(live ? [] : ["nurse", "physician", "navigator"]),
            ].map((s) => (
              <option key={s} value={s}>
                {scope(s)}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" disabled={busy}>
          {t("Invite", "邀请", "دعوة")}
        </button>
      </form>
    </section>
  );
  return (
    <>
      <div className="case-tools">
        <span>
          {t("Signed in as", "当前用户", "مسجل باسم")} <bdi>{data.name}</bdi> ·{" "}
          {scope(data.access.scope)}
        </span>
        <a href="/inbox">
          <Inbox aria-hidden />
          {t("Inbox", "收件箱", "الوارد")}
        </a>
        <a href="/settings">
          <Settings aria-hidden />
          {t("Settings", "设置", "الإعدادات")}
        </a>
      </div>
      <div className="page-heading">
        <h1>
          {heading}{" "}
          <span>
            {" "}
            / <bdi>{data.access.patient}</bdi>
          </span>
        </h1>
        <div className="sync">
          <small>
            {t("Last sync", "上次同步", "آخر تحديث")} {last}
          </small>
          <button
            type="button"
            className="quiet"
            onClick={refresh}
            aria-label={t("Refresh", "刷新", "تحديث")}
            title={t("Refresh", "刷新", "تحديث")}
          >
            <RefreshCw aria-hidden />
          </button>
        </div>
      </div>
      {data.access.term && (
        <strong>
          {t("Acting for", "代表", "نيابة عن")} {data.access.patient}
        </strong>
      )}
      <CaseTabs tabs={tabs} root={root} current={data.tab} />
      {data.labs && (
        <Labs
          key={data.id}
          caseId={data.id}
          rows={data.labs}
          refresh={refresh}
        />
      )}
      {data.timeline && (
        <Timeline
          key={data.id}
          caseId={data.id}
          rows={data.timeline}
          refresh={refresh}
        />
      )}
      <div role="status">{status}</div>
      {error && <p role="alert">{error}</p>}
      {data.access.term && (data.tab === "" || data.tab === "plan") && (
        <RecordTime
          key={data.access.term}
          data={data}
          busy={busy}
          save={save}
        />
      )}
      {data.tab === "plan" && <SharedMemories data={data} />}
      {!data.access.term && (data.archived || data.tab === "plan") && (
        <Plan key={data.id} data={data} busy={busy} save={save} />
      )}
      {!data.archived && data.tab === "" && (
        <div className="columns">
          <div>
            {data.access.scope === "coordinate" && (
              <CaregiverPulse
                key={data.access.grant}
                data={data}
                busy={busy}
                save={save}
              />
            )}
            {patient && (priority || visit || comfort || dose) && (
              <section>
                <Priorities plan={data.plan} root={root} comfort={comfort} />
                {dose?.entry.kind === "dose" && (
                  <>
                    <h2>
                      <a href={`${root}/plan#entry-${dose.id}`}>
                        {t(
                          "Last reported dose",
                          "最近一次用药记录",
                          "آخر جرعة مسجلة",
                        )}
                      </a>
                    </h2>
                    <DoseDetails entry={dose.entry} />
                    <small>
                      {dose.author} · {t("Saved", "保存于", "تم الحفظ")}{" "}
                      {new Date(dose.recorded * 1000).toISOString()}
                    </small>
                  </>
                )}
                {visit?.kind === "visit" && (
                  <>
                    <h2>
                      <a href={`${root}/plan#entry-${visit.id}`}>
                        {t("Next visit", "下次就诊", "الزيارة القادمة")}
                      </a>
                    </h2>
                    <p>
                      <bdi>{visit.text}</bdi> ·{" "}
                      <time dateTime={visit.at}>
                        {new Date(visit.at).toLocaleString(lang, {
                          timeZone: visit.zone,
                          timeZoneName: "shortOffset",
                        })}
                      </time>{" "}
                      <bdi>{visit.zone}</bdi>
                    </p>
                  </>
                )}
                {brief && (
                  <VisitPreview
                    brief={brief}
                    root={root}
                    sources={data.visitSources}
                  />
                )}
              </section>
            )}
            {patient && data.receiptSlot && (
              <CheckIn
                key={data.receiptSlot}
                slot={data.receiptSlot}
                comfort={comfort}
                data={data}
                caseId={data.id}
                refresh={refresh}
                busy={busy}
              />
            )}
            {patient && data.notes.length > 0 && (
              <section>
                <h2>{t("My check-ins", "我的记录", "سجلاتي")}</h2>
                {data.notes.map((n) => (
                  <article key={n.id} id={`checkin-${n.id}`} tabIndex={-1}>
                    <small>
                      {!n.state
                        ? privateLabel
                        : n.state === "resolved"
                          ? t(
                              "Follow-up closed",
                              "跟进已结束",
                              "أُغلقت المتابعة",
                            )
                          : n.state === "acknowledged"
                            ? t(
                                "Acknowledged by nurse",
                                "护士已确认",
                                "تم الاستلام من الممرضة",
                              )
                            : n.state === "backup"
                              ? t(
                                  "Drill · no current coverage. Backup review needed.",
                                  "演练 · 当前无人值守，需要后备人员复核。",
                                  "تمرين · لا توجد تغطية حالية. تلزم مراجعة بديلة.",
                                )
                              : n.state === "overdue"
                                ? t(
                                    "Drill · acknowledgment overdue. Backup review needed.",
                                    "演练 · 确认已逾期，需要后备人员复核。",
                                    "تمرين · تأخر تأكيد الاستلام. تلزم مراجعة بديلة.",
                                  )
                                : t(
                                    "Drill · awaiting acknowledgment",
                                    "演练 · 待确认",
                                    "تمرين · في انتظار التأكيد",
                                  )}
                    </small>
                    {n.assignee && (
                      <p>
                        {t("Assigned to", "负责人", "المسؤول")}{" "}
                        <bdi>{n.assignee}</bdi>
                        {n.due !== null && (
                          <>
                            {" · "}
                            {t(
                              "Drill deadline",
                              "演练截止时间",
                              "موعد انتهاء التمرين",
                            )}{" "}
                            <time
                              dir="ltr"
                              dateTime={new Date(n.due * 1000).toISOString()}
                            >
                              {new Date(n.due * 1000)
                                .toISOString()
                                .slice(0, 16)
                                .replace("T", " ")}{" "}
                              UTC
                            </time>
                          </>
                        )}
                      </p>
                    )}
                    <div id={`checkin-text-${n.id}`} dir="auto">
                      {n.text}
                    </div>
                    {n.state === "resolved" &&
                      (n.reply && n.repliedBy && n.repliedAt !== null ? (
                        <div className="observation">
                          <ReplyStamp
                            repliedBy={n.repliedBy}
                            repliedAt={n.repliedAt}
                          />
                          <p dir="auto">{n.reply}</p>
                        </div>
                      ) : (
                        <p role="alert">
                          {t(
                            "We couldn’t verify this reply. Contact your care team.",
                            "无法核实这条回复，请联系照护团队。",
                            "تعذّر التحقق من هذا الرد. تواصل مع فريق الرعاية.",
                          )}
                        </p>
                      ))}
                    {n.urgent === 1 && (
                      <p className="urgent">{getAcuteRiskResponse(lang)}</p>
                    )}
                    {(n.state === "overdue" || n.state === "backup") && (
                      <Backup
                        key={n.revision}
                        note={n}
                        covered={covered}
                        save={save}
                        busy={busy}
                      />
                    )}
                  </article>
                ))}
              </section>
            )}
            {data.access.scope === "nurse" && (
              <section>
                <h2>
                  {t(
                    "Assigned follow-ups",
                    "分配给我的跟进事项",
                    "المتابعات المسندة",
                  )}
                </h2>
                {!data.followUps.length && (
                  <p>
                    {t(
                      "No open follow-ups.",
                      "无待处理事项。",
                      "لا توجد متابعات مفتوحة.",
                    )}
                  </p>
                )}
                {data.followUps.map((item) => (
                  <TeamItem
                    key={item.id + item.revision}
                    item={item}
                    refresh={refresh}
                  />
                ))}
              </section>
            )}
            {!patient && tasks}
          </div>
          {patient && (
            <div>
              {comfort && ask}
              {tasks}
              {!comfort && ask}
            </div>
          )}
        </div>
      )}
      {!data.archived && data.tab === "circle" && (
        <div className="columns" onChangeCapture={() => setStatus("")}>
          <div>
            {members}
            {patient && !live && (
              <Nomination data={data} busy={busy} save={save} />
            )}
            <Circle data={data} save={save} busy={busy} />
            {!patient && tasks}
          </div>
          <div>
            {ask}
            {data.access.scope === "coordinate" && (
              <section id="support" tabIndex={-1}>
                <h2>{t("Ask for support", "请求支持", "طلب دعم")}</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    if (
                      await save(
                        {
                          kind: "support",
                          recipient: data.access.patientId,
                          text: String(new FormData(form).get("support")),
                        },
                        t("Request sent", "请求已发送", "أُرسل الطلب"),
                      )
                    )
                      form.reset();
                  }}
                >
                  <label>
                    {t("Only you and", "仅你和", "أنت فقط و")}{" "}
                    {data.access.patient}
                    <textarea name="support" required maxLength={2000} />
                  </label>
                  <p>
                    {t(
                      "Your private check-in stays private.",
                      "不会附上私密记录。",
                      "يبقى تسجيلك الخاص سريًا.",
                    )}
                  </p>
                  <button type="submit" disabled={busy}>
                    {t("Send request", "发送请求", "إرسال الطلب")}
                  </button>
                </form>
              </section>
            )}
            {data.helperSupport && data.access.grant && (
              <HelperSupport
                key={data.access.grant}
                grant={data.access.grant}
                data={data.helperSupport}
                busy={busy}
                save={save}
              />
            )}
            {data.support.map((item) => (
              <article key={item.id}>
                <strong>
                  {t("Support", "支持", "الدعم")} · {item.author} →{" "}
                  {data.access.patient}
                </strong>
                <p dir="auto">{item.text}</p>
              </article>
            ))}
            {patient && tasks}
          </div>
        </div>
      )}
      {data.recoveries && (
        <section>
          <h2>{t("Free retries", "免费重试", "إعادة محاولة مجانية")}</h2>
          <p>
            {t(
              "Only assigned service interruptions appear here. Results stay private to the patient.",
              "仅显示分配给您的服务中断。结果仅限患者查看。",
              "تظهر هنا فقط الانقطاعات المسندة إليك. النتائج خاصة بالمريض.",
            )}
          </p>
          {data.recoveries.map((r) => (
            <button
              key={r.id}
              id={`work-${r.id}`}
              type="button"
              disabled={busy}
              onClick={() =>
                save(
                  { kind: "recover", run: r.id },
                  t("Retry requested", "已请求重试", "طُلبت إعادة المحاولة"),
                )
              }
            >
              {t(
                "Retry Care Guide",
                "重试照护指南",
                "إعادة محاولة دليل الرعاية",
              )}{" "}
              · <bdi>{data.access.patient}</bdi> · {r.id.slice(0, 8)}
            </button>
          ))}
        </section>
      )}
      {data.copies && (
        <SharedGuides
          key={data.id}
          copies={data.copies}
          caseId={data.id}
          exact={data.exactGuide}
        />
      )}
      {data.guides && (
        <Insights
          tool={data.tool}
          readers={data.readers}
          exact={data.exactGuide}
          managers={managers}
          caseId={data.id}
          data={data.guides}
          save={save}
          refresh={refresh}
          busy={busy}
        />
      )}
      {data.tab === "records" && data.assigned && (
        <RecordTimeline key={data.id} assignments={data.assigned} />
      )}
      {data.records && <RecordTimeline key={data.id} records={data.records} />}
      {data.assigned && (
        <ReviewSources
          items={data.assigned}
          caseId={data.id}
          save={save}
          busy={busy}
          refresh={refresh}
          patient={data.access.patient}
        />
      )}
      {data.records && (
        <Records
          findings={data.findings}
          saving={busy}
          managers={managers}
          history={treatmentRows(data.plan)}
          physicians={data.members.flatMap((m) =>
            m.physicianCredential
              ? [{ id: m.id, name: m.name, credential: m.physicianCredential }]
              : [],
          )}
          records={data.records}
          caseId={data.id}
          save={save}
          refresh={refresh}
        />
      )}
      {!data.archived &&
        !data.assigned &&
        !data.records &&
        !data.guides &&
        !data.copies &&
        !data.recoveries &&
        ["records", "insights"].includes(data.tab) && (
          <section>
            <p>
              {t(
                "This section is unavailable for this role.",
                "此演示暂不提供该功能。",
                "هذا القسم غير متاح في العرض التجريبي.",
              )}
            </p>
          </section>
        )}
    </>
  );
}
