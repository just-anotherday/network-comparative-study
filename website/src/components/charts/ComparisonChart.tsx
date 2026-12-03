import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface Series {
  key: string;
  label: string;
  errorKey?: string;
  colorIndex?: number;
}
export interface PlotRow {
  label: string;
  [key: string]: string | number | number[] | null;
}
interface Props {
  data: PlotRow[];
  series: Series[];
  unit: string;
  digits: number;
  title: string;
}
const colors = ["var(--plot-a)", "var(--plot-b)", "var(--plot-c)"];

export default function ComparisonChart({
  data,
  series,
  unit,
  digits,
  title,
}: Props) {
  const format = (v: unknown) => {
    if (Array.isArray(v))
      return v.map((n) => Number(n).toFixed(digits)).join(" – ");
    return Number(v).toFixed(digits);
  };
  return (
    <div className="comparison-visual">
      <div className="figure-meta">
        <span>{unit}</span>
        <ul className="chart-key" aria-label="Chart legend">
          {series.map((s, i) => (
            <li key={s.key}>
              <i style={{ background: colors[s.colorIndex ?? i] }} />
              {s.label}
            </li>
          ))}
        </ul>
      </div>
      <div className="chart-area" role="group" aria-label={title}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            margin={{ top: 12, right: 10, left: 0, bottom: 0 }}
            barGap={3}
            accessibilityLayer
          >
            <CartesianGrid
              vertical={false}
              stroke="var(--line)"
              strokeDasharray="3 4"
            />
            <XAxis
              dataKey="label"
              interval={0}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              tickMargin={9}
              tickLine={false}
              axisLine={{ stroke: "var(--line)" }}
            />
            <YAxis
              width={48}
              tick={{ fill: "var(--muted)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--line)", opacity: 0.4 }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <div className="chart-hint">
                    <strong>{label}</strong>
                    {series.map((s) => {
                      const row = payload[0]?.payload;
                      const value = row?.[s.key];
                      if (value == null) return null;
                      return (
                        <span key={s.key}>
                          {s.label} · {format(value)} {unit}
                          {s.errorKey && row[s.errorKey] != null
                            ? ` ± ${format(row[s.errorKey])} SD`
                            : ""}
                        </span>
                      );
                    })}
                  </div>
                ) : null
              }
            />
            {series.map((s, i) => (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={colors[s.colorIndex ?? i]}
                maxBarSize={66}
                isAnimationActive={false}
                radius={[2, 2, 0, 0]}
              >
                {unit === "%" && s.label === "Loss" && (
                  <LabelList
                    dataKey={s.key}
                    position="top"
                    fill="var(--ink)"
                    fontSize={12}
                    formatter={(v) => Number(v).toFixed(digits) + "%"}
                  />
                )}
                {s.errorKey && (
                  <ErrorBar
                    dataKey={s.errorKey}
                    direction="y"
                    width={5}
                    strokeWidth={1.4}
                    stroke="var(--ink)"
                  />
                )}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
