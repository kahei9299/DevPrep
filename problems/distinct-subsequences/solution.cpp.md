## Approach

Use DP where `dp[j]` is the number of ways to form the first `j` characters of `t` from the processed prefix of `s`. Scan `s` left to right; when `s[i] == t[j]`, update `dp[j+1] += dp[j]`. Process `j` in reverse to avoid double-counting within the same character.

## Complexity Analysis

- **Time Complexity:** O(m·n) where m = |s|, n = |t|.
- **Space Complexity:** O(n) for the 1D DP array.

## C++20 Implementation

```cpp
#include <string>
using namespace std;

class Solution {
public:
    int numDistinct(string s, string t) {
        int n = t.size();
        vector<unsigned long long> dp(n + 1, 0);
        dp[0] = 1;
        for (char c : s) {
            for (int j = n - 1; j >= 0; j--) {
                if (c == t[j])
                    dp[j + 1] += dp[j];
            }
        }
        return (int)dp[n];
    }
};
```

## Important Edge Cases

- `t` longer than `s`: result is 0.
- Empty `t`: result is 1 (the empty subsequence).
- Intermediate counts can overflow int — use unsigned long long.
