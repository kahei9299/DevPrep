## Approach

Insert all numbers into a hash set. For each number that is the start of a sequence (i.e., `num - 1` is not in the set), count consecutive elements upward. Track the maximum length.

## Complexity Analysis

- **Time Complexity:** O(n) — each element is visited at most twice
- **Space Complexity:** O(n) for the hash set

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_set>
using namespace std;

class Solution {
public:
    int longestConsecutive(vector<int>& nums) {
        unordered_set<int> s(nums.begin(), nums.end());
        int best = 0;
        for (int x : s) {
            if (s.contains(x - 1)) continue;
            int len = 1;
            while (s.contains(x + len)) len++;
            best = max(best, len);
        }
        return best;
    }
};
```

## Important Edge Cases

- Empty array: returns 0
- All duplicates: sequence length is 1
- Negative numbers: handled naturally by the set
