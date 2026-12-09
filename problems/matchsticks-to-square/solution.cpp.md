## Approach

Compute the target side length (sum / 4). If the sum isn't divisible by 4 or any matchstick exceeds the target, return false. Sort descending for early pruning. Backtrack: try placing each matchstick into one of 4 sides, skipping sides that would overflow or are identical to a previously tried side at this level.

## Complexity Analysis

- **Time Complexity:** O(4^n) worst case, heavily pruned in practice.
- **Space Complexity:** O(n) recursion depth.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

class Solution {
public:
    bool makesquare(vector<int>& matchsticks) {
        int total = accumulate(matchsticks.begin(), matchsticks.end(), 0);
        if (total % 4 != 0) return false;
        int side = total / 4;
        ranges::sort(matchsticks, greater<>());
        if (matchsticks[0] > side) return false;
        int sides[4] = {};
        auto bt = [&](auto&& self, int i) -> bool {
            if (i == (int)matchsticks.size()) return true;
            for (int j = 0; j < 4; j++) {
                if (sides[j] + matchsticks[i] > side) continue;
                if (j > 0 && sides[j] == sides[j - 1]) continue;
                sides[j] += matchsticks[i];
                if (self(self, i + 1)) return true;
                sides[j] -= matchsticks[i];
            }
            return false;
        };
        return bt(bt, 0);
    }
};
```

## Important Edge Cases

- Fewer than 4 matchsticks → false.
- Sum not divisible by 4 → false.
- One matchstick equals the full side → valid if remaining form 3 sides.
