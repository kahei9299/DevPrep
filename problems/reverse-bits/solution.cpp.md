## Approach

Extract each bit from the input (LSB to MSB) and shift it into the result from MSB to LSB.

## Complexity Analysis

- **Time Complexity:** O(32) = O(1).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <cstdint>
using namespace std;

class Solution {
public:
    int reverseBits(int n) {
        uint32_t x = static_cast<uint32_t>(n);
        uint32_t result = 0;
        for (int i = 0; i < 32; i++) {
            result = (result << 1) | (x & 1);
            x >>= 1;
        }
        return static_cast<int>(result);
    }
};
```

## Important Edge Cases

- n = 0: returns 0.
- Input with leading zeros becomes trailing zeros in result.
