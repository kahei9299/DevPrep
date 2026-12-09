## Approach

Use a two-pointer technique. Overwrite elements that equal `val` by swapping in elements from the end of the array. Return the count of remaining elements.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int removeElement(vector<int>& nums, int val) {
        int k = 0;
        for (int x : nums) {
            if (x != val) {
                nums[k++] = x;
            }
        }
        return k;
    }
};
```

## Important Edge Cases

- All elements equal val: returns 0
- No elements equal val: returns original size
- Empty array: returns 0
