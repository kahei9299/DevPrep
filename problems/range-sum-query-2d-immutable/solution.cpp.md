## Approach

Build a 2D prefix sum matrix. The sum of any sub-rectangle can be computed in O(1) using inclusion-exclusion on four prefix sums.

## Complexity Analysis

- **Time Complexity:** O(m·n) for construction, O(1) per query
- **Space Complexity:** O(m·n) for the prefix sum matrix

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> sumRegion(vector<vector<int>>& matrix, vector<vector<int>>& queries) {
        int m = matrix.size(), n = matrix[0].size();
        vector<vector<int>> prefix(m + 1, vector<int>(n + 1, 0));
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                prefix[i+1][j+1] = matrix[i][j] + prefix[i][j+1] + prefix[i+1][j] - prefix[i][j];
            }
        }
        vector<int> result;
        for (auto& q : queries) {
            int r1 = q[0], c1 = q[1], r2 = q[2], c2 = q[3];
            result.push_back(prefix[r2+1][c2+1] - prefix[r1][c2+1] - prefix[r2+1][c1] + prefix[r1][c1]);
        }
        return result;
    }
};
```

## Important Edge Cases

- Single cell query: returns that cell's value
- Entire matrix query: returns total sum
- 1×1 matrix: prefix sum is the single value
