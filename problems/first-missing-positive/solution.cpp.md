## Approach

Use cyclic sort to place each positive integer i at index i-1. After rearranging, the first index where `nums[i] != i + 1` gives the missing positive. This runs in O(n) since each element is swapped at most once to its correct position.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int firstMissingPositive(vector<int>& nums) {
        int n = nums.size();
        for (int i = 0; i < n; i++) {
            while (nums[i] > 0 && nums[i] <= n && nums[nums[i] - 1] != nums[i]) {
                swap(nums[i], nums[nums[i] - 1]);
            }
        }
        for (int i = 0; i < n; i++) {
            if (nums[i] != i + 1) return i + 1;
        }
        return n + 1;
    }
};
```

## Important Edge Cases

- All positive consecutive from 1: answer is n + 1
- All negative: answer is 1
- Contains 0: treated like a negative number
- Duplicates: extras are ignored during cyclic sort
