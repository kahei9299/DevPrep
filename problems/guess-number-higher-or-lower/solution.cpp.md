## Approach

Binary search the range [1, n]. Call `game.guess(mid)`: if it returns 0 we found it, if -1 our guess is too high (search lower half), if 1 our guess is too low (search upper half).

## Complexity Analysis

- **Time Complexity:** O(log n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
class Solution {
public:
    int guessNumber(int n, GuessGame& game) {
        int lo = 1, hi = n;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int res = game.guess(mid);
            if (res == 0) return mid;
            if (res == -1) hi = mid - 1;
            else lo = mid + 1;
        }
        return lo;
    }
};
```

## Important Edge Cases

- n = 1 — the answer is always 1.
- Pick is 1 or n — search terminates at a boundary.
