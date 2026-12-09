## Approach

Use a slow pointer to track the write position. For each element, if it differs from the last written element, write it at the slow pointer position and advance.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int removeDuplicates(vector<int>& nums) {
        if (nums.empty()) return 0;
        int k = 1;
        for (int i = 1; i < (int)nums.size(); i++) {
            if (nums[i] != nums[k - 1]) {
                nums[k++] = nums[i];
            }
        }
        return k;
    }
};
```

## Important Edge Cases

- Single element: returns 1
- All identical: returns 1
- Already fully unique: returns original size
