## Approach

Repeatedly replace the number by the sum of squares of its digits. Use Floyd's cycle detection (slow/fast pointers) to detect if it loops. If it reaches 1, it's happy.

## Complexity Analysis

- **Time Complexity:** O(log n) per step, bounded total iterations.
- **Space Complexity:** O(1) with cycle detection.

## C++20 Implementation

```cpp
class Solution {
public:
    bool isHappy(int n) {
        auto next = [](int x) {
            int sum = 0;
            while (x) { int d = x % 10; sum += d * d; x /= 10; }
            return sum;
        };
        int slow = n, fast = next(n);
        while (fast != 1 && slow != fast) {
            slow = next(slow);
            fast = next(next(fast));
        }
        return fast == 1;
    }
};
```

## Important Edge Cases

- n = 1: happy immediately.
- Cycles that don't include 1 (e.g., 2 → 4 → 16 → ... → 4).
