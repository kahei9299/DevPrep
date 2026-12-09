## Approach

Rotate 90° clockwise in-place: first transpose the matrix (swap `[i][j]` with `[j][i]`), then reverse each row.

## Complexity Analysis

- **Time Complexity:** O(n²).
- **Space Complexity:** O(1) in-place.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    vector<vector<int>> rotate(vector<vector<int>>& matrix) {
        int n = matrix.size();
        for (int i = 0; i < n; i++)
            for (int j = i + 1; j < n; j++)
                swap(matrix[i][j], matrix[j][i]);
        for (auto& row : matrix)
            ranges::reverse(row);
        return matrix;
    }
};
```

## Important Edge Cases

- 1×1 matrix: no change.
- The function modifies in-place and returns the same matrix.
