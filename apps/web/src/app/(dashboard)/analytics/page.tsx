"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  TrendingUp,
  TrendingDown,
  PieChart as PieIcon,
  Calendar,
  Zap,
  Target,
  Award,
  ArrowUpRight,
  ArrowDownLeft,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { analyticsApi } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";

interface MonthlyTrendItem {
  month: string;
  spend: number;
  income: number;
}

interface CategoryItem {
  name: string;
  value: number;
  count?: number;
  percentage?: number;
  color: string;
}

interface AnalyticsMetrics {
  avgTransaction: number;
  biggestTransaction: number;
  busiestDay: string;
  savingsRate: string;
  totalOutflow: number;
  totalInflow: number;
}

const DEFAULT_TREND_DATA: MonthlyTrendItem[] = [
  { month: "Jan", spend: 0, income: 0 },
  { month: "Feb", spend: 0, income: 0 },
  { month: "Mar", spend: 0, income: 0 },
  { month: "Apr", spend: 0, income: 0 },
  { month: "May", spend: 0, income: 0 },
  { month: "Jun", spend: 0, income: 0 },
];

const DEFAULT_CATEGORY_DATA: CategoryItem[] = [];

const DEFAULT_METRICS: AnalyticsMetrics = {
  avgTransaction: 0,
  biggestTransaction: 0,
  busiestDay: "No activity",
  savingsRate: "0%",
  totalOutflow: 0,
  totalInflow: 0,
};

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState<"30D" | "90D" | "1Y">("30D");
  const [categoryScope, setCategoryScope] = useState<"SPENDING" | "ALL">("SPENDING");
  const [loading, setLoading] = useState(false);

  const [trendData, setTrendData] = useState<MonthlyTrendItem[]>(DEFAULT_TREND_DATA);
  const [categoryData, setCategoryData] = useState<CategoryItem[]>(DEFAULT_CATEGORY_DATA);
  const [allCategoryData, setAllCategoryData] = useState<CategoryItem[]>(DEFAULT_CATEGORY_DATA);
  const [metrics, setMetrics] = useState<AnalyticsMetrics>(DEFAULT_METRICS);

  // Hash-Map cache keyed by timeRange for O(1) instant retrieval on range toggles
  const analyticsCacheRef = useRef<
    Map<
      string,
      {
        trendData: MonthlyTrendItem[];
        categoryData: CategoryItem[];
        allCategoryData: CategoryItem[];
        metrics: AnalyticsMetrics;
      }
    >
  >(new Map());

  useEffect(() => {
    let cancelled = false;

    const cached = analyticsCacheRef.current.get(timeRange);
    if (cached) {
      setTrendData(cached.trendData);
      setCategoryData(cached.categoryData);
      setAllCategoryData(cached.allCategoryData);
      setMetrics(cached.metrics);
      return;
    }

    async function fetchAnalytics() {
      try {
        setLoading(true);
        const months = timeRange === "30D" ? 1 : timeRange === "90D" ? 3 : 12;
        const res = await analyticsApi.getSpendingTrend(months);
        if (cancelled) return;

        const data = res.data?.data || res.data;

        if (data) {
          const nextTrend =
            data.monthlyTrend && Array.isArray(data.monthlyTrend)
              ? data.monthlyTrend
              : DEFAULT_TREND_DATA;
          const nextCategories =
            data.categoryBreakdown && Array.isArray(data.categoryBreakdown)
              ? data.categoryBreakdown
              : data.categories && Array.isArray(data.categories)
                ? data.categories
                : DEFAULT_CATEGORY_DATA;
          const nextAllCategories =
            data.allCategoryBreakdown && Array.isArray(data.allCategoryBreakdown)
              ? data.allCategoryBreakdown
              : nextCategories;
          const nextMetrics: AnalyticsMetrics = data.metrics
            ? {
                avgTransaction: data.metrics.avgTransaction ?? 0,
                biggestTransaction: data.metrics.biggestTransaction ?? 0,
                busiestDay: data.metrics.busiestDay ?? "No activity",
                savingsRate: data.metrics.savingsRate ?? "0%",
                totalOutflow: data.metrics.totalOutflow ?? 0,
                totalInflow: data.metrics.totalInflow ?? 0,
              }
            : DEFAULT_METRICS;

          setTrendData(nextTrend);
          setCategoryData(nextCategories);
          setAllCategoryData(nextAllCategories);
          setMetrics(nextMetrics);
          analyticsCacheRef.current.set(timeRange, {
            trendData: nextTrend,
            categoryData: nextCategories,
            allCategoryData: nextAllCategories,
            metrics: nextMetrics,
          });
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Failed to load analytics data:", err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    fetchAnalytics();
    return () => {
      cancelled = true;
    };
  }, [timeRange]);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Financial Analytics &amp; Insights
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Analyze your spending patterns, categories, and wallet velocity
          </p>
        </div>

        {/* Time Selector */}
        <div className="flex items-center gap-1.5 p-1 bg-[#12121a] rounded-xl border border-[#1e1e2e]">
          {(["30D", "90D", "1Y"] as const).map((range) => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                timeRange === range
                  ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {range === "30D"
                ? "Last 30 Days"
                : range === "90D"
                  ? "Last 3 Months"
                  : "Last 1 Year"}
            </button>
          ))}
        </div>
      </div>

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-[#12121a] border-[#1e1e2e]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase">
              Avg. Transaction
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white tracking-tight">
            {formatCurrency(metrics.avgTransaction)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Across all transfers</p>
        </Card>

        <Card className="bg-[#12121a] border-[#1e1e2e]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase">
              Biggest Outflow
            </span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-white tracking-tight">
            {formatCurrency(metrics.biggestTransaction)}
          </p>
          <p className="text-xs text-slate-400 mt-1">Single highest transfer</p>
        </Card>

        <Card className="bg-[#12121a] border-[#1e1e2e]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase">
              Busiest Day
            </span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg font-bold text-white tracking-tight">
            {metrics.busiestDay}
          </p>
          <p className="text-xs text-slate-400 mt-1">Peak transaction day</p>
        </Card>

        <Card className="bg-[#12121a] border-[#1e1e2e]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase">
              Net Balance Ratio
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-emerald-400 tracking-tight">
            +{metrics.savingsRate}
          </p>
          <p className="text-xs text-slate-400 mt-1">Inflow exceeds outflow</p>
        </Card>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending & Income Area Chart (2 cols) */}
        <div className="lg:col-span-2">
          <Card className="bg-[#12121a] border-[#1e1e2e] p-6 h-full">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-bold text-white">
                  Cash Flow Trend
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Monthly comparison between earnings received &amp; expenses
                  spent
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-indigo-500" />
                  <span className="text-slate-300">Income</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-rose-500" />
                  <span className="text-slate-300">Spent</span>
                </div>
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient
                      id="incomeGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient
                      id="spendGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#1e1e2e"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={{ stroke: "#1e1e2e" }}
                  />
                  <YAxis
                    stroke="#6b7280"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) =>
                      val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#12121a",
                      borderColor: "#2d2d44",
                      borderRadius: "0.75rem",
                      color: "#fff",
                      fontSize: "0.75rem",
                    }}
                    formatter={(val: number) => [`₹${val}`, "Amount"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="income"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#incomeGradient)"
                  />
                  <Area
                    type="monotone"
                    dataKey="spend"
                    stroke="#f43f5e"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#spendGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Categories Pie Chart (1 col) */}
        <div>
          {(() => {
            const activeList =
              categoryScope === "SPENDING" ? categoryData : allCategoryData;
            const nonZeroCategories = activeList.filter((c) => c.value > 0);
            const scopeTotal = nonZeroCategories.reduce((acc, c) => acc + c.value, 0);
            const pieSeries =
              nonZeroCategories.length > 0
                ? nonZeroCategories
                : [{ name: "No Activity", value: 1, count: 0, percentage: 0, color: "#1e1e2e" }];

            return (
              <Card className="bg-[#12121a] border-[#1e1e2e] p-6 h-full flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                        <PieIcon className="w-4 h-4 text-indigo-400" />
                        By Category
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {categoryScope === "SPENDING"
                          ? "Expenditure breakdown"
                          : "All completed transactions"}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 p-0.5 bg-[#0a0a0f] border border-[#1e1e2e] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setCategoryScope("SPENDING")}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                          categoryScope === "SPENDING"
                            ? "bg-indigo-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        Spending
                      </button>
                      <button
                        type="button"
                        onClick={() => setCategoryScope("ALL")}
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                          categoryScope === "ALL"
                            ? "bg-indigo-500 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        All Txns
                      </button>
                    </div>
                  </div>

                  <div className="h-52 w-full relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieSeries}
                          cx="50%"
                          cy="50%"
                          innerRadius={54}
                          outerRadius={80}
                          paddingAngle={nonZeroCategories.length > 1 ? 4 : 0}
                          dataKey="value"
                          stroke="none"
                        >
                          {pieSeries.map((entry, index) => (
                            <Cell key={`cell-${entry.name}-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        {nonZeroCategories.length > 0 && (
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#12121a",
                              borderColor: "#2d2d44",
                              borderRadius: "0.75rem",
                              color: "#fff",
                              fontSize: "0.75rem",
                            }}
                            itemStyle={{ color: "#e2e8f0" }}
                            formatter={(val: number, name: string, item: { payload?: CategoryItem }) => {
                              const pct =
                                item?.payload?.percentage ??
                                (scopeTotal > 0 ? Math.round((val / scopeTotal) * 1000) / 10 : 0);
                              const countText = item?.payload?.count
                                ? ` · ${item.payload.count} txn${item.payload.count > 1 ? "s" : ""}`
                                : "";
                              return [`${formatCurrency(val)} (${pct}%${countText})`, name];
                            }}
                          />
                        )}
                      </PieChart>
                    </ResponsiveContainer>

                    {/* Center Donut Summary */}
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                        {categoryScope === "SPENDING" ? "Total Spent" : "Total Volume"}
                      </span>
                      <span className="text-sm font-extrabold text-white mt-0.5">
                        {formatCurrency(scopeTotal)}
                      </span>
                    </div>
                  </div>

                  {/* Legend List */}
                  <div className="space-y-2.5 mt-4">
                    {nonZeroCategories.length > 0 ? (
                      nonZeroCategories.map((cat) => {
                        const pct =
                          cat.percentage ??
                          (scopeTotal > 0 ? Math.round((cat.value / scopeTotal) * 1000) / 10 : 0);
                        return (
                          <div
                            key={cat.name}
                            className="flex items-center justify-between text-xs gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: cat.color }}
                              />
                              <span className="text-slate-300 truncate">{cat.name}</span>
                              {cat.count ? (
                                <span className="text-[10px] text-slate-500 shrink-0">
                                  ({cat.count})
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#1e1e2e] text-slate-300">
                                {pct}%
                              </span>
                              <span className="font-semibold text-white">
                                {formatCurrency(cat.value)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-xs text-slate-500 text-center py-2">
                        No completed transactions in this period yet.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#1e1e2e] text-center">
                  <span className="text-xs text-slate-400">
                    Categorized from payment tags, notes &amp; transaction type.
                  </span>
                </div>
              </Card>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
