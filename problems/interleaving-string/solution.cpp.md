## Approach

2D DP. dp[i][j] = true if s3[0..i+j-1] is an interleaving of s1[0..i-1] and s2[0..j-1]. Transition: dp[i][j] = (dp[i-1][j] && s1[i-1]==s3[i+j-1]) || (dp[i][j-1] && s2[j-1]==s3[i+j-1]). Optimize to 1D.

## Complexity Analysis

- **Time Complexity:** O(m × n) where m = |s1|, n = |s2|.
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    bool isInterleave(string s1, string s2, string s3) {
        int m = s1.size(), n = s2.size();
        if (m + n != (int)s3.size()) return false;
        vector<bool> dp(n + 1, false);
        for (int i = 0; i <= m; i++)
            for (int j = 0; j <= n; j++) {
                if (i == 0 && j == 0) { dp[j] = true; continue; }
                bool fromTop = i > 0 && dp[j] && s1[i-1] == s3[i+j-1];
                bool fromLeft = j > 0 && dp[j-1] && s2[j-1] == s3[i+j-1];
                dp[j] = fromTop || fromLeft;
            }
        return dp[n];
    }
};
```

## Important Edge Cases

- Length mismatch: immediately false.
- One string empty: s3 must equal the other.
- Duplicate characters making multiple interleaving paths.
