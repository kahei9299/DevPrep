## Approach

Sort the array. Backtrack using a visited array. At each position, skip an element if it's the same as the previous one and the previous wasn't used (this avoids generating duplicate permutations).

## Complexity Analysis

- **Time Complexity:** O(n! × n) in the worst case.
- **Space Complexity:** O(n) for the visited array and recursion.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> permuteUnique(vector<int>& nums) {
        ranges::sort(nums);
        int n = nums.size();
        vector<vector<int>> result;
        vector<int> cur;
        vector<bool> used(n, false);
        auto bt = [&](auto&& self) -> void {
            if ((int)cur.size() == n) {
                result.push_back(cur);
                return;
            }
            for (int i = 0; i < n; i++) {
                if (used[i]) continue;
                if (i > 0 && nums[i] == nums[i - 1] && !used[i - 1]) continue;
                used[i] = true;
                cur.push_back(nums[i]);
                self(self);
                cur.pop_back();
                used[i] = false;
            }
        };
        bt(bt);
        return result;
    }
};
```

## Important Edge Cases

- All elements identical → one permutation.
- All elements distinct → same as Permutations.
- Two duplicates among otherwise distinct elements.
