## Approach

Maintain four boundaries (top, bottom, left, right). Traverse right, then down, then left, then up, shrinking boundaries after each direction. Stop when boundaries cross.

## Complexity Analysis

- **Time Complexity:** O(m·n).
- **Space Complexity:** O(1) extra (excluding output).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> spiralOrder(vector<vector<int>>& matrix) {
        vector<int> res;
        int top = 0, bot = matrix.size() - 1, left = 0, right = matrix[0].size() - 1;
        while (top <= bot && left <= right) {
            for (int j = left; j <= right; j++) res.push_back(matrix[top][j]);
            top++;
            for (int i = top; i <= bot; i++) res.push_back(matrix[i][right]);
            right--;
            if (top <= bot) {
                for (int j = right; j >= left; j--) res.push_back(matrix[bot][j]);
                bot--;
            }
            if (left <= right) {
                for (int i = bot; i >= top; i--) res.push_back(matrix[i][left]);
                left++;
            }
        }
        return res;
    }
};
```

## Important Edge Cases

- Single row or single column.
- 1×1 matrix.
