import { formatCurrency } from './formatCurrency.js';

const integerFormatter = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
});

export function formatStatisticsNumber(value) {
    const number = Number(value);

    return Number.isFinite(number) ? integerFormatter.format(number) : '—';
}

export function formatStatisticsCurrency(value) {
    const number = Number(value);

    return Number.isFinite(number) ? formatCurrency(number) : '—';
}

export function formatStatisticsDate(value, granularity = 'day') {
    const date = new Date(`${value}T00:00:00Z`);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    const options = granularity === 'month'
        ? { month: 'short', year: 'numeric', timeZone: 'UTC' }
        : { month: 'short', day: 'numeric', timeZone: 'UTC' };

    return new Intl.DateTimeFormat('en-US', options).format(date);
}
