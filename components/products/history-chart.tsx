"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatVND } from "@/lib/utils";

export type HistoryPoint = { label: string; price: number | null; rate: number | null };

// Trục X là thứ tự các lần ghi (không theo thời gian thực) để các thay đổi sát nhau vẫn tách rõ.
export function HistoryChart({ data }: { data: HistoryPoint[] }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Biểu đồ giá bán và % hoa hồng theo thời gian">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            stroke="var(--border)" />
          <YAxis
            yAxisId="price"
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            stroke="var(--border)"
            width={80}
            tickFormatter={(v: number) => formatVND(v)}
          />
          <YAxis
            yAxisId="rate"
            orientation="right"
            tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
            stroke="var(--border)"
            width={48}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              boxShadow: "0 8px 24px var(--shadow)",
            }}
            labelStyle={{ color: "var(--muted-foreground)" }}
            itemStyle={{ color: "var(--popover-foreground)" }}
            formatter={(v, name) => (name === "Giá bán" ? formatVND(Number(v)) : `${v}%`)}
          />
          <Legend />
          <Line
            yAxisId="price"
            type="monotone"
            dataKey="price"
            name="Giá bán"
            stroke="var(--chart-1)"
            strokeWidth={2}
            connectNulls
          />
          <Line
            yAxisId="rate"
            type="monotone"
            dataKey="rate"
            name="% hoa hồng"
            stroke="var(--chart-2)"
            strokeWidth={2}
            strokeDasharray="5 3"
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
