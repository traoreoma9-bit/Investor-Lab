#ifndef INVESTOR_FINANCE_CORE_H
#define INVESTOR_FINANCE_CORE_H
#include <stddef.h>
double il_compound_future_value(double principal, double monthly_rate, unsigned int months, double monthly_contribution);
double il_portfolio_value(const double *quantities, const double *prices, size_t count);
double il_portfolio_cost(const double *quantities, const double *average_costs, size_t count);
double il_portfolio_concentration(const double *quantities, const double *prices, size_t count);
#endif
