#include "finance_core.h"
#include <assert.h>
#include <math.h>
#include <stdio.h>
int main(void) {
    const double q[] = {2.0, 3.0};
    const double p[] = {100.0, 50.0};
    const double a[] = {80.0, 40.0};
    assert(fabs(il_portfolio_value(q, p, 2) - 350.0) < 1e-9);
    assert(fabs(il_portfolio_cost(q, a, 2) - 280.0) < 1e-9);
    assert(fabs(il_portfolio_concentration(q, p, 2) - (200.0/350.0*100.0)) < 1e-9);
    assert(fabs(il_compound_future_value(1000.0, 0.01, 2, 100.0) - 1221.1) < 1e-9);
    assert(isnan(il_portfolio_value(NULL, NULL, 1)));
    puts("C finance core: all tests passed");
    return 0;
}
