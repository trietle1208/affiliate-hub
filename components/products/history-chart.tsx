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
    <div className="h-80 w-full" role="img" aria-label="Biểu đồ giá bán và % hoa hồng theo thời gian">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis
            yAxisId="price"
            tick={{ fontSize: 12 }}
            width={80}
            tickFormatter={(v: number) => formatVND(v)}
          />
          <YAxis
            yAxisId="rate"
            orientation="right"
            tick={{ fontSize: 12 }}
            width={48}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            formatter={(v, name) => (name === "Giá bán" ? formatVND(Number(v)) : `${v}%`)}
          />
          <Legend />
          <Line
            yAxisId="price"
            type="monotone"
            dataKey="price"
            name="Giá bán"
            stroke="var(--color-primary)"
            strokeWidth={2}
            connectNulls
          />
          <Line
            yAxisId="rate"
            type="monotone"
            dataKey="rate"
            name="% hoa hồng"
            stroke="#059669"
            strokeWidth={2}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
