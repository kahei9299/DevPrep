## Approach

Classic DP: `dp[i][j]` = min operations to convert `word1[0..i-1]` to `word2[0..j-1]`. If characters match, `dp[i][j] = dp[i-1][j-1]`. Otherwise, take 1 + min of insert, delete, replace. Optimize to 1D.

## Complexity Analysis

- **Time Complexity:** O(m·n).
- **Space Complexity:** O(n) with 1D optimization.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int minDistance(string word1, string word2) {
        int m = word1.size(), n = word2.size();
        vector<int> dp(n + 1);
        for (int j = 0; j <= n; j++) dp[j] = j;
        
        for (int i = 1; i <= m; i++) {
            int prev = dp[0];
            dp[0] = i;
            for (int j = 1; j <= n; j++) {
                int tmp = dp[j];
                if (word1[i - 1] == word2[j - 1])
                    dp[j] = prev;
                else
                    dp[j] = 1 + min({prev, dp[j], dp[j - 1]});
                prev = tmp;
            }
        }
        return dp[n];
    }
};
```

## Important Edge Cases

- One or both strings empty: answer is the length of the other.
- Identical strings: answer is 0.
