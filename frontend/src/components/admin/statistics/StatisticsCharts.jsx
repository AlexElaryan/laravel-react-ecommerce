import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

import StatisticsMetricCards from './StatisticsMetricCards.jsx';
import {
    formatStatisticsCurrency,
    formatStatisticsDate,
    formatStatisticsNumber,
} from '../../../utils/formatStatistics.js';

const STATUS_COLORS = {
    pending: '#c08a28',
    processing: '#52799d',
    paid: '#3e8455',
    cancelled: '#b94f4a',
};

function formatStatus(status) {
    return status.charAt(0).toUpperCase() + status.slice(1);
}

function ChartEmptyState({ message }) {
    return (
        <div className="statistics-chart-empty">
            <span className="statistics-empty-mark" aria-hidden="true">—</span>
            <p>{message}</p>
        </div>
    );
}

function ChartCard({ title, description, children }) {
    return (
        <section className="statistics-chart-card">
            <div className="statistics-chart-heading">
                <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                </div>
            </div>
            {children}
        </section>
    );
}

function RevenueChart({ rows, granularity }) {
    const hasSales = rows.some((row) => Number(row.revenue) > 0);

    return (
        <ChartCard
            title="Revenue over time"
            description={granularity === 'day' ? 'Daily paid sales' : 'Monthly paid sales'}
        >
            {!hasSales ? (
                <ChartEmptyState message="No sales in the selected period." />
            ) : (
                <div className="statistics-chart" role="img" aria-label="Revenue over time chart">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={rows} margin={{ top: 10, right: 12, bottom: 4, left: 8 }}>
                            <CartesianGrid stroke="#e9edf2" strokeDasharray="4 4" vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickFormatter={(value) => formatStatisticsDate(value, granularity)}
                                tick={{ fill: '#68778a', fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                minTickGap={22}
                            />
                            <YAxis
                                tickFormatter={formatStatisticsCurrency}
                                tick={{ fill: '#68778a', fontSize: 11 }}
                                axisLine={false}
                                tickLine={false}
                                width={82}
                            />
                            <Tooltip
                                labelFormatter={(value) => formatStatisticsDate(value, granularity)}
                                formatter={(value) => [formatStatisticsCurrency(value), 'Revenue']}
                                contentStyle={{
                                    border: '1px solid #dfe5ec',
                                    borderRadius: '8px',
                                    boxShadow: '0 8px 24px rgba(28, 42, 59, 0.12)',
                                }}
                            />
                            <Line
                                type="monotone"
                                dataKey="revenue"
                                name="Revenue"
                                stroke="#39745b"
                                strokeWidth={3}
                                dot={{ r: 3, fill: '#39745b', strokeWidth: 0 }}
                                activeDot={{ r: 6 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            )}
        </ChartCard>
    );
}

function OrdersStatusChart({ breakdown }) {
    const hasOrders = breakdown.some((item) => Number(item.orders) > 0);

    return (
        <ChartCard
            title="Orders by status"
            description="Current status of orders in the selected period"
        >
            <div className="statistics-status-layout">
                {hasOrders ? (
                    <div className="statistics-status-chart" role="img" aria-label="Orders by status chart">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={breakdown}
                                    dataKey="orders"
                                    nameKey="status"
                                    innerRadius="58%"
                                    outerRadius="82%"
                                    paddingAngle={3}
                                    stroke="none"
                                >
                                    {breakdown.map((item) => (
                                        <Cell
                                            key={item.status}
                                            fill={STATUS_COLORS[item.status] ?? '#8290a1'}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip
                                    formatter={(value, name) => [
                                        formatStatisticsNumber(value),
                                        formatStatus(String(name)),
                                    ]}
                                />
                                <Legend
                                    verticalAlign="bottom"
                                    height={28}
                                    formatter={(value) => formatStatus(String(value))}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <ChartEmptyState message="No orders in the selected period." />
                )}

                <ul className="statistics-status-list">
                    {breakdown.map((item) => (
                        <li key={item.status}>
                            <span
                                className="statistics-status-dot"
                                style={{ backgroundColor: STATUS_COLORS[item.status] ?? '#8290a1' }}
                                aria-hidden="true"
                            />
                            <span>{formatStatus(item.status)}</span>
                            <strong>{formatStatisticsNumber(item.orders)}</strong>
                        </li>
                    ))}
                </ul>
            </div>
        </ChartCard>
    );
}

function OrdersTimelineChart({ rows, granularity }) {
    const hasOrders = rows.some((row) => Number(row.total_orders) > 0);

    return (
        <ChartCard
            title="Orders over time"
            description={granularity === 'day' ? 'Orders grouped by creation date' : 'Orders grouped by creation month'}
        >
            {!hasOrders ? (
                <ChartEmptyState message="No orders in the selected period." />
            ) : (
                <div className="statistics-chart" role="img" aria-label="Orders over time chart">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={rows} margin={{ top: 10, right: 12, bottom: 4, left: 8 }}>
                            <CartesianGrid stroke="#e9edf2" strokeDasharray="4 4" vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickFormatter={(value) => formatStatisticsDate(value, granularity)}
                                tick={{ fill: '#68778a', fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                minTickGap={22}
                            />
                            <YAxis
                                allowDecimals={false}
                                tickFormatter={formatStatisticsNumber}
                                tick={{ fill: '#68778a', fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                                width={42}
                            />
                            <Tooltip
                                labelFormatter={(value) => formatStatisticsDate(value, granularity)}
                                formatter={(value) => [formatStatisticsNumber(value), 'Orders']}
                            />
                            <Bar
                                dataKey="total_orders"
                                name="Orders"
                                fill="#547d9f"
                                radius={[5, 5, 0, 0]}
                                maxBarSize={38}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
        </ChartCard>
    );
}

export function SalesStatistics({ data }) {
    const summaryCards = [
        {
            label: 'Total revenue',
            formattedValue: formatStatisticsCurrency(data.summary.total_revenue),
            icon: 'revenue',
        },
        {
            label: 'Paid orders',
            value: data.summary.paid_orders,
            icon: 'orders',
        },
        {
            label: 'Average order value',
            formattedValue: formatStatisticsCurrency(data.summary.average_order_value),
            icon: 'revenue',
        },
        {
            label: 'Products sold',
            value: data.summary.products_sold,
            icon: 'sold',
        },
    ];

    return (
        <div className="statistics-section-content">
            <StatisticsMetricCards items={summaryCards} className="statistics-four-column" />
            <RevenueChart
                rows={data.revenue_over_time}
                granularity={data.granularity}
            />
        </div>
    );
}

export function OrdersStatistics({ data }) {
    const totalOrders = Number(data.summary.total_orders);

    return (
        <div className="statistics-section-content">
            <div className="statistics-total-callout">
                <div>
                    <span>Total orders</span>
                    <strong>{formatStatisticsNumber(totalOrders)}</strong>
                </div>
                <p>Order counts are based on creation date.</p>
            </div>
            <div className="statistics-chart-grid">
                <OrdersStatusChart breakdown={data.status_breakdown} />
                <OrdersTimelineChart
                    rows={data.orders_over_time}
                    granularity={data.granularity}
                />
            </div>
        </div>
    );
}
