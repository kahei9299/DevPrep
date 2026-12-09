## Approach

Extract digits from right to left, building the reversed number. Check for overflow before each multiplication/addition step.

## Complexity Analysis

- **Time Complexity:** O(log x) — number of digits.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <climits>
using namespace std;

class Solution {
public:
    int reverse(int x) {
        int result = 0;
        while (x != 0) {
            int digit = x % 10;
            if (result > INT_MAX / 10 || (result == INT_MAX / 10 && digit > 7)) return 0;
            if (result < INT_MIN / 10 || (result == INT_MIN / 10 && digit < -8)) return 0;
            result = result * 10 + digit;
            x /= 10;
        }
        return result;
    }
};
```

## Important Edge Cases

- Overflow: return 0 (e.g., reversing 1534236469).
- Negative numbers: handled naturally by `%` and `/`.
- Trailing zeros become leading zeros and are dropped.
