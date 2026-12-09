## Approach

Build the result in two passes. First pass computes prefix products from the left. Second pass multiplies in suffix products from the right. Each element gets the product of everything except itself.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1) beyond the output array

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> productExceptSelf(vector<int>& nums) {
        int n = nums.size();
        vector<int> result(n, 1);
        int prefix = 1;
        for (int i = 0; i < n; i++) {
            result[i] = prefix;
            prefix *= nums[i];
        }
        int suffix = 1;
        for (int i = n - 1; i >= 0; i--) {
            result[i] *= suffix;
            suffix *= nums[i];
        }
        return result;
    }
};
```

## Important Edge Cases

- Array contains a zero: all products except at the zero's position are zero
- Two zeros: all products are zero
- Single element: product except self is 1
