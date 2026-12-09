## Approach

BFS or DP. dp[i] = minimum perfect squares summing to i. dp[i] = min(dp[i - j*j] + 1) for all j where j*j <= i. Initialize dp[0] = 0.

## Complexity Analysis

- **Time Complexity:** O(n × √n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int numSquares(int n) {
        vector<int> dp(n + 1, n + 1);
        dp[0] = 0;
        for (int i = 1; i <= n; i++)
            for (int j = 1; j * j <= i; j++)
                dp[i] = min(dp[i], dp[i - j*j] + 1);
        return dp[n];
    }
};
```

## Important Edge Cases

- n is a perfect square: return 1.
- n = 1: return 1.
- By Lagrange's four-square theorem, the answer is at most 4.
