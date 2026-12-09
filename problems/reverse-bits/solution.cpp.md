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
    uint32_t reverseBits(uint32_t n) {
        uint32_t result = 0;
        for (int i = 0; i < 32; i++) {
            result = (result << 1) | (n & 1);
            n >>= 1;
        }
        return result;
    }
};
```

## Important Edge Cases

- n = 0: returns 0.
- Input with leading zeros becomes trailing zeros in result.
