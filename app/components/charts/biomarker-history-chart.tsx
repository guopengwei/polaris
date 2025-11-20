import { format } from "date-fns";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PatientBiomarkerReading } from "~/lib/services/patient-dashboard.server";

interface BiomarkerHistoryChartProps {
  data: PatientBiomarkerReading[];
  unit?: string;
  referenceMin?: number | null;
  referenceMax?: number | null;
}

export function BiomarkerHistoryChart({
  data,
  unit,
  referenceMin,
  referenceMax,
}: BiomarkerHistoryChartProps) {
  // Sort data by date ascending
  const sortedData = [...data].sort(
    (a, b) =>
      new Date(a.observedAt).getTime() - new Date(b.observedAt).getTime(),
  );

  // Format dates for display
  const chartData = sortedData.map((reading) => ({
    ...reading,
    date: new Date(reading.observedAt).getTime(),
    displayDate: format(new Date(reading.observedAt), "MMM d, yyyy"),
  }));

  // Calculate domain for Y-axis to add some padding
  const values = chartData
    .map((d) => d.value)
    .filter((v): v is number => v !== null);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);

  // Add reference range to domain calculation if they exist
  const domainMin =
    referenceMin != null ? Math.min(minVal, referenceMin) : minVal;
  const domainMax =
    referenceMax != null ? Math.max(maxVal, referenceMax) : maxVal;

  const padding = (domainMax - domainMin) * 0.1 || 10; // 10% padding or default 10

  return (
    <div className="h-[300px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            type="number"
            domain={["dataMin", "dataMax"]}
            tickFormatter={(tick) => format(new Date(tick), "MMM d")}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickMargin={10}
          />
          <YAxis
            domain={[domainMin - padding, domainMax + padding]}
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            tickFormatter={(val) => val.toFixed(1)}
            width={40}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="rounded-lg border bg-background p-3 shadow-sm">
                    <div className="mb-1 font-medium text-sm">
                      {data.displayDate}
                    </div>
                    <div className="font-bold text-primary">
                      {data.value} {unit}
                    </div>
                    {data.referenceMin != null && data.referenceMax != null && (
                      <div className="text-muted-foreground text-xs">
                        Ref: {data.referenceMin} - {data.referenceMax}
                      </div>
                    )}
                  </div>
                );
              }
              return null;
            }}
          />
          {referenceMin != null && (
            <ReferenceLine
              y={referenceMin}
              stroke="var(--muted-foreground)"
              strokeDasharray="3 3"
              label={{
                value: "Min",
                position: "insideBottomLeft",
                fill: "var(--muted-foreground)",
                fontSize: 10,
              }}
            />
          )}
          {referenceMax != null && (
            <ReferenceLine
              y={referenceMax}
              stroke="var(--muted-foreground)"
              strokeDasharray="3 3"
              label={{
                value: "Max",
                position: "insideTopLeft",
                fill: "var(--muted-foreground)",
                fontSize: 10,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--primary)"
            strokeWidth={2}
            dot={{ r: 4, fill: "var(--background)", strokeWidth: 2 }}
            activeDot={{ r: 6, fill: "var(--primary)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
