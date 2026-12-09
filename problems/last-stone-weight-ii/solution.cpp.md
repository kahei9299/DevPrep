## Approach

Equivalent to partitioning stones into two groups and minimizing |sum1 - sum2|. This is the same as the subset-sum problem: find the largest achievable subset sum ≤ total/2. Answer = total - 2 × bestSum.

## Complexity Analysis

- **Time Complexity:** O(n × S) where S = total sum / 2.
- **Space Complexity:** O(S).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

class Solution {
public:
    int lastStoneWeightII(vector<int>& stones) {
        int total = accumulate(stones.begin(), stones.end(), 0);
        int target = total / 2;
        vector<bool> dp(target + 1, false);
        dp[0] = true;
        for (int s : stones)
            for (int j = target; j >= s; j--)
                dp[j] = dp[j] || dp[j - s];
        for (int j = target; j >= 0; j--)
            if (dp[j]) return total - 2 * j;
        return total;
    }
};
```

## Important Edge Cases

- Single stone: return its weight.
- Two equal stones: return 0.
- All stones equal weight, odd count: return one stone weight.
