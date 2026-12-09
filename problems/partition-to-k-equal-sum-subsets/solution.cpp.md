## Approach

Same approach as Matchsticks to Square but generalized to k buckets. Compute target = sum / k. Sort descending for pruning. Backtrack: try assigning each number to one of k buckets, skipping overflows and duplicate bucket states.

## Complexity Analysis

- **Time Complexity:** O(k^n) worst case, pruned heavily.
- **Space Complexity:** O(n + k).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

class Solution {
public:
    bool canPartitionKSubsets(vector<int>& nums, int k) {
        int total = accumulate(nums.begin(), nums.end(), 0);
        if (total % k != 0) return false;
        int target = total / k;
        ranges::sort(nums, greater<>());
        if (nums[0] > target) return false;
        vector<int> buckets(k, 0);
        auto bt = [&](auto&& self, int i) -> bool {
            if (i == (int)nums.size()) return true;
            for (int j = 0; j < k; j++) {
                if (buckets[j] + nums[i] > target) continue;
                if (j > 0 && buckets[j] == buckets[j - 1]) continue;
                buckets[j] += nums[i];
                if (self(self, i + 1)) return true;
                buckets[j] -= nums[i];
            }
            return false;
        };
        return bt(bt, 0);
    }
};
```

## Important Edge Cases

- k = 1 → always true (one subset is the whole array).
- k equals array size → each element must equal target.
- Sum not divisible by k → false.
