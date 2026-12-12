"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, LabelList } from "recharts";

// Single-hue charts (magnitude only) so color never has to carry identity.
const HUE = "#a855f7";
const GRID = "rgba(255,255,255,0.06)";
const AXIS = { fill: "#a99bc4", fontSize: 11 };

const tooltipStyle = {
  contentStyle: { background: "#160d26", border: "1px solid #2a1d40", borderRadius: 12, fontSize: 12 },
  labelStyle: { color: "#f4f0ff", fontWeight: 600 },
  itemStyle: { color: "#f4f0ff" },
  cursor: { stroke: "rgba(168,85,247,0.4)", fill: "rgba(168,85,247,0.08)" },
};

export function EngagementChart({ data, label = "Fan actions" }: { data: { day: string; value: number }[]; label?: string }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="eng" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={HUE} stopOpacity={0.45} />
              <stop offset="100%" stopColor={HUE} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis dataKey="day" tick={AXIS} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS} axisLine={false} tickLine={false} />
          <Tooltip {...tooltipStyle} formatter={(v) => [v as number, label]} />
          <Area isAnimationActive={false} type="monotone" dataKey="value" stroke={HUE} strokeWidth={2} fill="url(#eng)" activeDot={{ r: 5, stroke: "#07040d", strokeWidth: 2 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function HBars({ data, unit = "" }: { data: { name: string; value: number }[]; unit?: string }) {
  return (
    <div className="w-full" style={{ height: Math.max(120, data.length * 40) }}>
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide />
          <YAxis type="category" dataKey="name" tick={AXIS} axisLine={false} tickLine={false} width={150} />
          <Tooltip {...tooltipStyle} formatter={(v) => [`${v}${unit}`, ""]} />
          <Bar isAnimationActive={false} dataKey="value" fill={HUE} radius={[0, 4, 4, 0]} barSize={16}>
            <LabelList dataKey="value" position="right" fill="#f4f0ff" fontSize={11} formatter={(v) => `${v}${unit}`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
