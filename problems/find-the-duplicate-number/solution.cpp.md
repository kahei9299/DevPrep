## Approach

Floyd's cycle detection on the array treated as a linked list where `nums[i]` is the next pointer. The duplicate creates a cycle. Find the cycle intersection, then find the cycle entrance which is the duplicate.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int findDuplicate(vector<int>& nums) {
        int slow = nums[0], fast = nums[0];
        do {
            slow = nums[slow];
            fast = nums[nums[fast]];
        } while (slow != fast);
        slow = nums[0];
        while (slow != fast) {
            slow = nums[slow];
            fast = nums[fast];
        }
        return slow;
    }
};
```

## Important Edge Cases

- Duplicate appears more than twice.
- Duplicate is 1 or n.
- Minimum array size (2 elements).
