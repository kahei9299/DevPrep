## Approach

Use bit manipulation: `a ^ b` gives the sum without carry, `(a & b) << 1` gives the carry. Repeat until carry is 0. Use unsigned to avoid undefined behavior with signed left shift of negative values.

## Complexity Analysis

- **Time Complexity:** O(32) = O(1).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    int getSum(int a, int b) {
        unsigned ua = a, ub = b;
        while (ub) {
            unsigned carry = ua & ub;
            ua ^= ub;
            ub = carry << 1;
        }
        return static_cast<int>(ua);
    }
};
```

## Important Edge Cases

- Negative numbers: works correctly with two's complement unsigned arithmetic.
- One operand is 0: returns the other.
