## Approach

Each element appears in exactly 2^(n-1) subsets. The XOR total of all subsets equals (OR of all elements) × 2^(n-1). This works because each bit that is set in any element contributes to half of all subsets.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int subsetXORSum(vector<int>& nums) {
        int orAll = 0;
        for (int x : nums) orAll |= x;
        return orAll << (nums.size() - 1);
    }
};
```

## Important Edge Cases

- Single element → its value (2^0 = 1 subset).
- All zeros → 0.
- All elements identical → XOR cancels in even-size subsets; only odd-size subsets contribute.
