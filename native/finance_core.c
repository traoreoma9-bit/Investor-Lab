#include "finance_core.h"
#include <math.h>

double il_compound_future_value(double principal, double monthly_rate, unsigned int months, double monthly_contribution) {
    if (!isfinite(principal) || !isfinite(monthly_rate) || !isfinite(monthly_contribution) ||
        principal < 0.0 || monthly_rate <= -1.0 || monthly_contribution < 0.0) return NAN;
    double total = principal;
    for (unsigned int i = 0; i < months; ++i) total = total * (1.0 + monthly_rate) + monthly_contribution;
    return total;
}

static int valid_arrays(const double *a, const double *b, size_t n) {
    return n == 0 || (a != NULL && b != NULL);
}

double il_portfolio_value(const double *quantities, const double *prices, size_t count) {
    if (!valid_arrays(quantities, prices, count)) return NAN;
    double total = 0.0;
    for (size_t i = 0; i < count; ++i) {
        if (!isfinite(quantities[i]) || !isfinite(prices[i]) || quantities[i] < 0.0 || prices[i] < 0.0) return NAN;
        total += quantities[i] * prices[i];
    }
    return total;
}

double il_portfolio_cost(const double *quantities, const double *average_costs, size_t count) {
    if (!valid_arrays(quantities, average_costs, count)) return NAN;
    double total = 0.0;
    for (size_t i = 0; i < count; ++i) {
        if (!isfinite(quantities[i]) || !isfinite(average_costs[i]) || quantities[i] < 0.0 || average_costs[i] < 0.0) return NAN;
        total += quantities[i] * average_costs[i];
    }
    return total;
}

double il_portfolio_concentration(const double *quantities, const double *prices, size_t count) {
    if (!valid_arrays(quantities, prices, count)) return NAN;
    double total = 0.0, largest = 0.0;
    for (size_t i = 0; i < count; ++i) {
        if (!isfinite(quantities[i]) || !isfinite(prices[i]) || quantities[i] < 0.0 || prices[i] < 0.0) return NAN;
        double v = quantities[i] * prices[i];
        total += v;
        if (v > largest) largest = v;
    }
    return total > 0.0 ? largest / total * 100.0 : 0.0;
}
