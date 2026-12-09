## Approach

Count set bits using `n & (n - 1)` which clears the lowest set bit each iteration. Alternatively, use `std::popcount` from C++20.

## Complexity Analysis

- **Time Complexity:** O(k) where k is the number of set bits.
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <bit>
using namespace std;

class Solution {
public:
    int hammingWeight(int n) {
        return popcount(static_cast<unsigned int>(n));
    }
};
```

## Important Edge Cases

- n = 0: returns 0.
- All bits set.
