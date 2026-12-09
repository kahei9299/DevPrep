## Approach

Use two pointers — one at the start and one at the end. If the sum is too small, move the left pointer right. If too large, move the right pointer left. The sorted property guarantees convergence.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& numbers, int target) {
        int l = 0, r = (int)numbers.size() - 1;
        while (l < r) {
            int sum = numbers[l] + numbers[r];
            if (sum == target) return {l + 1, r + 1};
            if (sum < target) l++;
            else r--;
        }
        return {};
    }
};
```

## Important Edge Cases

- Indices are 1-based in the output
- Negative numbers: works naturally with two pointers
- Multiple valid pairs: any valid pair is acceptable
