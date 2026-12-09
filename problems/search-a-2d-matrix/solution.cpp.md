## Approach

Treat the 2D matrix as a flattened sorted array. Binary search over indices 0..m*n-1, mapping each index to row and column via divmod.

## Complexity Analysis

- **Time Complexity:** O(log(m·n)).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool searchMatrix(vector<vector<int>>& matrix, int target) {
        int m = matrix.size(), n = matrix[0].size();
        int lo = 0, hi = m * n - 1;
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int val = matrix[mid / n][mid % n];
            if (val == target) return true;
            if (val < target) lo = mid + 1;
            else hi = mid - 1;
        }
        return false;
    }
};
```

## Important Edge Cases

- Single row or single column matrix.
- Target smaller than first element or larger than last.
- 1×1 matrix.
