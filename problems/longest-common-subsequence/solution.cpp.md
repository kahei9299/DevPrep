## Approach

Classic 2D DP. dp[i][j] = LCS of text1[0..i-1] and text2[0..j-1]. If characters match, dp[i][j] = dp[i-1][j-1] + 1. Otherwise, dp[i][j] = max(dp[i-1][j], dp[i][j-1]). Optimize to 1D.

## Complexity Analysis

- **Time Complexity:** O(m × n).
- **Space Complexity:** O(n) with 1D optimization.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    int longestCommonSubsequence(string text1, string text2) {
        int m = text1.size(), n = text2.size();
        vector<int> dp(n + 1, 0);
        for (int i = 1; i <= m; i++) {
            int prev = 0;
            for (int j = 1; j <= n; j++) {
                int tmp = dp[j];
                if (text1[i-1] == text2[j-1]) dp[j] = prev + 1;
                else dp[j] = max(dp[j], dp[j-1]);
                prev = tmp;
            }
        }
        return dp[n];
    }
};
```

## Important Edge Cases

- One or both strings empty: return 0.
- Identical strings: LCS is the entire string.
- No common characters: return 0.
