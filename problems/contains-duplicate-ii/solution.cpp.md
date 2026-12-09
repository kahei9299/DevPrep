## Approach

Use a sliding window hash set of size k. For each element, check if it's in the set (duplicate within distance k). Add the new element and remove the oldest if the window exceeds size k.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(min(n, k))

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_set>
using namespace std;

class Solution {
public:
    bool containsNearbyDuplicate(vector<int>& nums, int k) {
        unordered_set<int> window;
        for (int i = 0; i < (int)nums.size(); i++) {
            if (window.contains(nums[i])) return true;
            window.insert(nums[i]);
            if ((int)window.size() > k) {
                window.erase(nums[i - k]);
            }
        }
        return false;
    }
};
```

## Important Edge Cases

- k = 0: only identical elements at same index (impossible)
- k >= n: check all pairs
- No duplicates: returns false
