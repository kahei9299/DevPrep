## Approach

Use a hash map to store each element's value and index. For each element, check if `target - nums[i]` exists in the map. This gives a single-pass O(n) solution.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(n) for the hash map

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < (int)nums.size(); i++) {
            int complement = target - nums[i];
            if (seen.contains(complement)) {
                return {seen[complement], i};
            }
            seen[nums[i]] = i;
        }
        return {};
    }
};
```

## Important Edge Cases

- Exactly two elements: must be the answer
- Negative numbers: complement can be larger than target
- Duplicate values: same value at different indices
