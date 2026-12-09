## Approach

Backtracking: swap each unused element into the current position, recurse on the remaining positions, then swap back. When the current position equals the array length, record the permutation.

## Complexity Analysis

- **Time Complexity:** O(n! × n) — n! permutations, each O(n) to copy.
- **Space Complexity:** O(n) recursion depth.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> permute(vector<int>& nums) {
        vector<vector<int>> result;
        auto bt = [&](auto&& self, int start) -> void {
            if (start == (int)nums.size()) {
                result.push_back(nums);
                return;
            }
            for (int i = start; i < (int)nums.size(); i++) {
                swap(nums[start], nums[i]);
                self(self, start + 1);
                swap(nums[start], nums[i]);
            }
        };
        bt(bt, 0);
        return result;
    }
};
```

## Important Edge Cases

- Single element → one permutation.
- Two elements → two permutations.
- All elements distinct (guaranteed by problem).
