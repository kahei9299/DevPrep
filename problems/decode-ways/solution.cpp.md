## Approach

dp[i] = number of ways to decode s[0..i-1]. If s[i-1] != '0', dp[i] += dp[i-1] (single digit). If s[i-2..i-1] forms 10-26, dp[i] += dp[i-2] (two digits). Leading '0' means 0 ways.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1) with two variables.

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    int numDecodings(string s) {
        if (s.empty() || s[0] == '0') return 0;
        int n = s.size();
        int prev2 = 1, prev1 = 1;
        for (int i = 1; i < n; i++) {
            int cur = 0;
            if (s[i] != '0') cur += prev1;
            int two = (s[i-1] - '0') * 10 + (s[i] - '0');
            if (two >= 10 && two <= 26) cur += prev2;
            prev2 = prev1;
            prev1 = cur;
        }
        return prev1;
    }
};
```

## Important Edge Cases

- String starting with '0': return 0.
- "10": valid (J), return 1.
- "30": invalid second digit for two-digit code, but '3' alone + '0' alone is invalid → depends on context.
- Consecutive zeros: return 0.
