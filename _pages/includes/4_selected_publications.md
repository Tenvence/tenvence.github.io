## Selected Publications {#selected-publications}

{% comment %}
  每篇论文对应一个 _papers/*.md 文件，按 order 排序。
  image_size 可填图片的 [宽, 高]，用于加载前占位。通讯作者姓名后加 ✉。
  venue_logo 选填 images/venues/ 下的文件名。links 按展示顺序填写资源名和网址。
  论文标题用三级标题。作者、会议、资源链接、摘要和徽章各自成段，段间留一行空行。
  作者段标记为 .paper-authors，会议段标记为 .paper-venue，摘要段标记为 .paper-tldr。
{% endcomment %}

{% assign selected_papers = site.papers | sort: "order" %}
{% for paper in selected_papers %}
{% include paper-box.html paper=paper %}
{% endfor %}
