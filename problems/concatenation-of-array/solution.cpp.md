## Approach

Append the input array to itself. The result is `nums` concatenated with `nums`.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(n) for the output array

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> getConcatenation(vector<int>& nums) {
        vector<int> ans(nums.begin(), nums.end());
        ans.insert(ans.end(), nums.begin(), nums.end());
        return ans;
    }
};
```

## Important Edge Cases

- Single-element array: returns `[x, x]`
- Already duplicated content: still doubles it
