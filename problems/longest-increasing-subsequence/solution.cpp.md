## Approach

Patience sorting / binary search approach. Maintain a list `tails` where tails[i] is the smallest tail element for an increasing subsequence of length i+1. For each number, binary search for the position to replace or extend.

## Complexity Analysis

- **Time Complexity:** O(n log n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int lengthOfLIS(vector<int>& nums) {
        vector<int> tails;
        for (int x : nums) {
            auto it = lower_bound(tails.begin(), tails.end(), x);
            if (it == tails.end()) tails.push_back(x);
            else *it = x;
        }
        return tails.size();
    }
};
```

## Important Edge Cases

- Already sorted: LIS is the entire array.
- Strictly decreasing: LIS length is 1.
- Duplicate values: strictly increasing, so duplicates don't extend.
