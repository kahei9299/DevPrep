## Approach

XOR all numbers. Since `a ^ a = 0` and `a ^ 0 = a`, all pairs cancel out, leaving the single number.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int singleNumber(vector<int>& nums) {
        int result = 0;
        for (int x : nums) result ^= x;
        return result;
    }
};
```

## Important Edge Cases

- Single element array.
- Negative numbers: XOR works the same on binary representation.
