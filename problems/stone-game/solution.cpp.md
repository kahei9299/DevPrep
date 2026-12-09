## Approach

The first player always wins because with an even number of piles, they can always choose to take all odd-indexed or all even-indexed piles. One of those sums must be strictly greater. So always return true.

Alternatively, interval DP: dp[i][j] = max score difference for the current player on piles[i..j].

## Complexity Analysis

- **Time Complexity:** O(1) for the mathematical insight, O(n²) for the DP approach.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool stoneGame(vector<int>& piles) {
        return true;
    }
};
```

## Important Edge Cases

- Two piles: first player picks the larger one.
- The mathematical proof relies on the even-length constraint and distinct pile values.
