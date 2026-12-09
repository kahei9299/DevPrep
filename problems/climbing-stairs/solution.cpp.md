## Approach

Classic DP equivalent to Fibonacci. dp[i] = dp[i-1] + dp[i-2]. Since we only need the previous two values, use two variables instead of an array.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    int climbStairs(int n) {
        if (n <= 2) return n;
        int a = 1, b = 2;
        for (int i = 3; i <= n; i++) {
            int c = a + b;
            a = b;
            b = c;
        }
        return b;
    }
};
```

## Important Edge Cases

- n=1: return 1.
- n=2: return 2.
