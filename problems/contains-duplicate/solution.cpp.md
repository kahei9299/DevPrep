## Approach

Insert elements into a hash set. If an element is already in the set when we try to insert it, we have a duplicate.

## Complexity Analysis

- **Time Complexity:** O(n) average case
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_set>
using namespace std;

class Solution {
public:
    bool containsDuplicate(vector<int>& nums) {
        unordered_set<int> seen;
        for (int x : nums) {
            if (seen.contains(x)) return true;
            seen.insert(x);
        }
        return false;
    }
};
```

## Important Edge Cases

- Empty array: no duplicates
- Single element: no duplicates
- All identical elements: duplicate on second element
