## Approach

Binary exponentiation. If n is negative, compute `1/x` with `|n|`. Square the base and halve the exponent each step. Multiply into the result when the exponent is odd.

## Complexity Analysis

- **Time Complexity:** O(log n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    string myPow(string x, int n) {
        double base = stod(x);
        long long exp = n;
        if (exp < 0) { base = 1.0 / base; exp = -exp; }
        double result = 1.0;
        while (exp > 0) {
            if (exp & 1) result *= base;
            base *= base;
            exp >>= 1;
        }
        char buf[64];
        snprintf(buf, sizeof(buf), "%.17g", result);
        return buf;
    }
};
```

## Important Edge Cases

- n = INT_MIN: use long long to avoid overflow on negation.
- x = 0 and n > 0: returns "0".
- x = 1: returns "1" for any n.
