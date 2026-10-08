/** Structural diagnostics only; never log SQL parameters, decisions or evidence. */
export function patientActionDiagnostics(error: unknown) {
  const codes = new Set<string>();
  let cause = error;
  for (let depth = 0; depth < 4 && cause instanceof Error; depth++) {
    const message = cause.message;
    const sqlite = message.match(/\bSQLITE_[A-Z_]+\b/u)?.[0];
    if (sqlite) codes.add(sqlite);
    if (/D1_TYPE_ERROR|undefined.*bind|bind.*undefined/iu.test(message))
      codes.add("invalid_binding");
    if (/too many SQL variables/iu.test(message))
      codes.add("sql_variable_limit");
    if (/too many terms in compound SELECT/iu.test(message))
      codes.add("sql_compound_select_limit");
    if (/syntax error/iu.test(message)) codes.add("sql_syntax_error");
    const missing = message.match(
      /no such (column|table): ([a-zA-Z_][a-zA-Z0-9_.]*)/u,
    );
    if (missing) codes.add(`missing_${missing[1]}:${missing[2]}`);
    cause = cause.cause;
  }
  return {
    kind: error instanceof Error ? error.name : typeof error,
    codes: [...codes],
  };
}
