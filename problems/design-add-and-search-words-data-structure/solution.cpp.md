## Approach

Build a trie for `addWord`. For `search`, traverse the trie character by character. When encountering '.', branch to all 26 children recursively. Return true if any branch finds a complete match.

## Complexity Analysis

- **Time Complexity:** O(n) for addWord. O(26^d × n) worst case for search with d dots.
- **Space Complexity:** O(total characters) for the trie.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

struct TrieNode {
    TrieNode* children[26] = {};
    bool isEnd = false;
};

class WordDictionary {
    TrieNode root;
    bool dfs(TrieNode* node, const string& word, int i) {
        if (i == (int)word.size()) return node->isEnd;
        if (word[i] == '.') {
            for (auto* child : node->children)
                if (child && dfs(child, word, i + 1)) return true;
            return false;
        }
        auto* child = node->children[word[i] - 'a'];
        return child && dfs(child, word, i + 1);
    }
public:
    WordDictionary() {}
    void addWord(const string& word) {
        auto* node = &root;
        for (char c : word) {
            int idx = c - 'a';
            if (!node->children[idx]) node->children[idx] = new TrieNode();
            node = node->children[idx];
        }
        node->isEnd = true;
    }
    bool search(const string& word) { return dfs(&root, word, 0); }
};

class Solution {
public:
    vector<string> solve(vector<string>& operations, vector<string>& values) {
        vector<string> result;
        WordDictionary* wd = nullptr;
        for (int i = 0; i < (int)operations.size(); i++) {
            const auto& op = operations[i];
            if (op == "WordDictionary") {
                delete wd;
                wd = new WordDictionary();
                result.push_back("null");
            } else if (op == "addWord") {
                wd->addWord(values[i]);
                result.push_back("null");
            } else if (op == "search") {
                result.push_back(wd->search(values[i]) ? "true" : "false");
            }
        }
        delete wd;
        return result;
    }
};
```

## Important Edge Cases

- Pattern is all dots → matches any word of that length.
- No words added → search always returns false.
- Pattern with dots at the beginning or end.
