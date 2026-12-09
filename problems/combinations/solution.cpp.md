## Approach

Backtracking: build combinations of k elements from [1, n]. At each step, choose the next number greater than the last chosen, ensuring combinations are generated in sorted order without duplicates.

## Complexity Analysis

- **Time Complexity:** O(C(n, k) × k) — generating each combination takes O(k) to copy.
- **Space Complexity:** O(k) recursion depth.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> combine(int n, int k) {
        vector<vector<int>> result;
        vector<int> cur;
        auto bt = [&](auto&& self, int start) -> void {
            if ((int)cur.size() == k) {
                result.push_back(cur);
                return;
            }
            for (int i = start; i <= n - (k - (int)cur.size()) + 1; i++) {
                cur.push_back(i);
                self(self, i + 1);
                cur.pop_back();
            }
        };
        bt(bt, 1);
        return result;
    }
};
```

## Important Edge Cases

- k = n → one combination: all numbers.
- k = 1 → n combinations, each a single number.
- k = 0 → one combination: the empty set.
