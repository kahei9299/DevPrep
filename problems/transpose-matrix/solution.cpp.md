## Approach

Create a new matrix with dimensions swapped (rows ↔ cols). Copy `matrix[i][j]` to `result[j][i]`.

## Complexity Analysis

- **Time Complexity:** O(m·n).
- **Space Complexity:** O(m·n) for the result.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> transpose(vector<vector<int>>& matrix) {
        int m = matrix.size(), n = matrix[0].size();
        vector<vector<int>> res(n, vector<int>(m));
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                res[j][i] = matrix[i][j];
        return res;
    }
};
```

## Important Edge Cases

- Non-square matrix: dimensions swap.
- 1×1 matrix.
