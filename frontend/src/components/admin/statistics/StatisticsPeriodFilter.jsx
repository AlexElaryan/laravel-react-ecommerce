const PERIOD_OPTIONS = [
    ['today', 'Today'],
    ['yesterday', 'Yesterday'],
    ['last_7_days', 'Last 7 days'],
    ['last_30_days', 'Last 30 days'],
    ['this_month', 'This month'],
    ['last_month', 'Last month'],
    ['all_time', 'All time'],
    ['month', 'Specific month'],
    ['custom', 'Custom date range'],
];

const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
];

function StatisticsPeriodFilter({
    filters,
    validationMessage,
    onChange,
}) {
    return (
        <section className="statistics-filter-panel" aria-label="Reporting period filters">
            <div className="statistics-filter-title">
                <div>
                    <h2>Reporting period</h2>
                    <p>Choose the dates used for sales and order reporting.</p>
                </div>
                <span className="statistics-utc-note">Dates reported in UTC</span>
            </div>

            <div className="statistics-filter-controls">
                <div className="form-field statistics-period-field">
                    <label htmlFor="statistics-period">Period</label>
                    <select
                        id="statistics-period"
                        value={filters.period}
                        onChange={(event) => onChange('period', event.target.value)}
                    >
                        {PERIOD_OPTIONS.map(([value, label]) => (
                            <option key={value} value={value}>{label}</option>
                        ))}
                    </select>
                </div>

                {filters.period === 'month' && (
                    <>
                        <div className="form-field">
                            <label htmlFor="statistics-month">Month</label>
                            <select
                                id="statistics-month"
                                value={filters.month}
                                onChange={(event) => onChange('month', event.target.value)}
                            >
                                {MONTHS.map((month, index) => (
                                    <option key={month} value={index + 1}>{month}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-field statistics-year-field">
                            <label htmlFor="statistics-year">Year</label>
                            <input
                                id="statistics-year"
                                type="number"
                                min="2000"
                                max="2100"
                                step="1"
                                value={filters.year}
                                onChange={(event) => onChange('year', event.target.value)}
                            />
                        </div>
                    </>
                )}

                {filters.period === 'custom' && (
                    <>
                        <div className="form-field">
                            <label htmlFor="statistics-from">Start date</label>
                            <input
                                id="statistics-from"
                                type="date"
                                value={filters.from}
                                max={filters.to || undefined}
                                aria-invalid={Boolean(validationMessage)}
                                onChange={(event) => onChange('from', event.target.value)}
                            />
                        </div>
                        <div className="form-field">
                            <label htmlFor="statistics-to">End date</label>
                            <input
                                id="statistics-to"
                                type="date"
                                value={filters.to}
                                min={filters.from || undefined}
                                aria-invalid={Boolean(validationMessage)}
                                onChange={(event) => onChange('to', event.target.value)}
                            />
                        </div>
                    </>
                )}
            </div>

            {validationMessage && (
                <p className="statistics-validation-message" role="alert">
                    {validationMessage}
                </p>
            )}
        </section>
    );
}

export default StatisticsPeriodFilter;
